import { launchBrowser } from '../crawler/browser.ts';
import { assertResolvedAddressIsPublic, extractDomStateHash, installNavigationGuard, validateTargetUrl } from '../crawler/ariaExtractor.ts';
import { randomUUID } from 'node:crypto';
import { findStatePath } from './stateSync.ts';
import { assertToolArguments } from './toolArguments.ts';
import type { AriaAnchor, CompiledRun } from '../types/index.ts';
import type { Locator, Page } from 'playwright';

export class GuardrailError extends Error {
  readonly code = 'GUARDRAIL_APPROVAL_REQUIRED';
  readonly status = 409;

  constructor(
    readonly detail: {
      toolName: string;
      selector: string;
      targetUrl: string;
      transition: string;
      consequence: string;
    },
  ) {
    super('GUARDRAIL_APPROVAL_REQUIRED');
    this.name = 'GuardrailError';
  }
}

function normalizeStateId(value: string | null | undefined): string {
  if (!value) return '';
  return value.replace(/[_-]/g, '').toLowerCase();
}

async function uniqueLocator(page: Page, primary?: string, fallback?: string): Promise<Locator | null> {
  for (const selector of [primary, fallback]) {
    if (!selector) continue;
    const matches = page.locator(selector);
    if (await matches.count() === 1) return matches.first();
  }
  return null;
}

function legacyControlSelector(key: string): string {
  const quoted = JSON.stringify(key);
  const kebab = key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  return `input[name=${quoted}], textarea[name=${quoted}], select[name=${quoted}], [aria-label=${quoted}], [data-anchor-id="input-${kebab}"]`;
}

export interface ExecuteInput {
  run: CompiledRun;
  toolName: string;
  args: Record<string, unknown>;
  approvalToken?: string;
  sessionCookie?: { name: string; value: string; url: string };
}

export interface ExecuteResult {
  jsonRpcRequest: Record<string, unknown>;
  jsonRpcResponse: Record<string, unknown>;
  activeStateId: string;
  screenshotDataUrl: string | null;
}

export async function executeLiveTool(input: ExecuteInput): Promise<ExecuteResult> {
  const tool = input.run.tools.find((item) => item.name === input.toolName);
  if (!tool) throw new Error(`Unknown tool: ${input.toolName}`);

  const approvalToken = input.approvalToken
    ?? (typeof input.args?.approvalToken === 'string' ? input.args.approvalToken : undefined);
  const effectiveArgs = {
    ...(input.args ?? {}),
    ...(approvalToken !== undefined ? { approvalToken } : {}),
  };
  const request = {
    jsonrpc: '2.0',
    id: randomUUID(),
    method: 'tools/call',
    params: { name: tool.name, arguments: effectiveArgs },
  };

  if (tool.requiresApproval && approvalToken !== 'VOID') {
    throw new GuardrailError({
      toolName: tool.name,
      selector: tool.locator,
      targetUrl: input.run.targetUrl,
      transition: `${tool.fromStateId} -> ${tool.toStateId}`,
      consequence: tool.description,
    });
  }

  assertToolArguments(tool, effectiveArgs);

  const targetUrl = validateTargetUrl(input.run.targetUrl);
  const specimenOrigin = new URL(process.env.MARROW_SPECIMEN_ORIGIN ?? 'http://localhost:3000').origin;
  await assertResolvedAddressIsPublic(targetUrl, targetUrl.origin === specimenOrigin);

  const browser = await launchBrowser();
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    if (input.sessionCookie) await context.addCookies([input.sessionCookie]);
    const page = await context.newPage();
    await installNavigationGuard(page);
    await page.goto(targetUrl.toString(), { waitUntil: 'domcontentloaded', timeout: 20000 });
    const landedUrl = validateTargetUrl(page.url());
    await assertResolvedAddressIsPublic(landedUrl, landedUrl.origin === specimenOrigin);
    await page.waitForSelector('body', { timeout: 15000 });
    // Do not dispatch a tool before async framework bundles have hydrated the
    // controls. A pre-hydration click is silently lost and would otherwise be
    // reported as a successful execution in the original state.
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => undefined);
    const anchorsById = new Map<string, AriaAnchor>();
    for (const state of input.run.states) {
      for (const anchor of state.ariaAnchors) anchorsById.set(anchor.id, anchor);
    }

    const observeState = async (): Promise<string | null> => {
      const marker = await page.evaluate(() => {
        const element = document.querySelector('[data-berth-state]');
        return element ? element.getAttribute('data-berth-state') : null;
      });
      if (marker) return marker;
      // Generic targets do not carry Berth's marker. Use the same DOM hash as
      // the crawler and never substitute the compiled destination as a fact.
      const observed = await extractDomStateHash(page);
      return input.run.states.find((state) => state.domStateHash === observed.hash)?.id ?? null;
    };

    const clickAnchor = async (anchorId: string): Promise<void> => {
      const anchor = anchorsById.get(anchorId);
      const selector = anchor?.locator ?? anchor?.dataLocator ?? `[data-anchor-id="${anchorId}"]`;
      const target = await uniqueLocator(page, anchor?.locator, anchor?.dataLocator ?? `[data-anchor-id="${anchorId}"]`);
      if (!target) throw new Error(`Anchor not found uniquely on live page: ${selector}`);
      await target.click({ timeout: 8000 });
      await page.waitForTimeout(250);
    };

    // Synchronise the live page to the transition source state before acting.
    let observedBefore = await observeState();
    if (observedBefore && tool.fromStateId && normalizeStateId(observedBefore) !== normalizeStateId(tool.fromStateId)) {
      const path = findStatePath(input.run.transitions, observedBefore, tool.fromStateId);
      if (!path) {
        throw new Error(`Source state mismatch: expected ${tool.fromStateId}, page is at ${observedBefore}`);
      }
      for (const anchorId of path) {
        await clickAnchor(anchorId);
        const current = await observeState();
        if (current && normalizeStateId(current) !== normalizeStateId(observedBefore)) observedBefore = current;
      }
      observedBefore = await observeState();
      if (observedBefore && normalizeStateId(observedBefore) !== normalizeStateId(tool.fromStateId)) {
        throw new Error(`Could not reach source state ${tool.fromStateId}, page is at ${observedBefore}`);
      }
    }

    // Apply validated arguments to their compiled controls. No silent catch:
    // an MCP success must mean every supplied value reached the real control.
    for (const [key, value] of Object.entries(effectiveArgs)) {
      if (key === 'approvalToken' || value === undefined || value === null) continue;
      const compiledControl = tool.argumentLocators?.[key];
      const control = await uniqueLocator(
        page,
        compiledControl?.locator ?? legacyControlSelector(key),
        compiledControl?.dataLocator,
      );
      if (!control) throw new Error(`No unique live control found for argument ${key}`);
      const tag = await control.evaluate((element) => element.tagName.toLowerCase());
      const inputType = compiledControl?.inputType ?? await control.getAttribute('type') ?? '';
      if (inputType === 'checkbox' || inputType === 'radio') {
        if (typeof value !== 'boolean') throw new Error(`Argument ${key} must be boolean`);
        await control.setChecked(value);
        if (await control.isChecked() !== value) throw new Error(`Argument ${key} did not reach the live control`);
      } else {
        if (tag === 'select') await control.selectOption(String(value));
        else await control.fill(String(value));
        if (await control.inputValue() !== String(value)) {
          throw new Error(`Argument ${key} did not reach the live control`);
        }
      }
    }

    const locator = await uniqueLocator(page, tool.locator, tool.dataLocator);
    if (!locator) {
      throw new Error(`Anchor not found uniquely on live page: ${tool.locator}`);
    }
    const before = await observeState();
    await locator.click({ timeout: 8000 });
    await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => undefined);
    if (before) {
      await page.waitForFunction(
        (previous) => {
          const current = document.querySelector('[data-berth-state]')?.getAttribute('data-berth-state');
          return current !== undefined && current !== previous;
        },
        before,
        { timeout: 12000 },
      ).catch(() => undefined);
    }
    await page.waitForTimeout(300);
    const image = await page.screenshot({ type: 'jpeg', quality: 40 });
    const response = {
      jsonrpc: '2.0',
      id: request.id,
      result: {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              tool: tool.name,
              from: tool.fromStateId,
              to: tool.toStateId,
              arguments: effectiveArgs,
              approved: tool.requiresApproval,
            }),
          },
        ],
      },
    };
    const observedAfter = await observeState();
    const activeStateId = observedAfter ?? before ?? 'Unobserved';
    const result = (response.result as { content: Array<{ type?: string; text: string }> });
    const payload = JSON.parse(result.content[0]?.text ?? '{}') as Record<string, unknown>;
    payload.observedState = activeStateId;
    result.content[0] = { type: 'text', text: JSON.stringify(payload) };
    await context.close();
    return {
      jsonRpcRequest: request,
      jsonRpcResponse: response,
      activeStateId,
      screenshotDataUrl: `data:image/jpeg;base64,${image.toString('base64')}`,
    };
  } finally {
    await browser.close();
  }
}
