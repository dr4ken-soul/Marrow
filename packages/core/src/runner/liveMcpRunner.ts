import { launchBrowser } from '../crawler/browser.ts';
import { randomUUID } from 'node:crypto';
import type { CompiledRun } from '../types/index.ts';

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

  const request = {
    jsonrpc: '2.0',
    id: randomUUID(),
    method: 'tools/call',
    params: { name: tool.name, arguments: input.args ?? {} },
  };

  if (tool.requiresApproval && input.approvalToken !== 'VOID') {
    throw new GuardrailError({
      toolName: tool.name,
      selector: tool.locator,
      targetUrl: input.run.targetUrl,
      transition: `${tool.fromStateId} -> ${tool.toStateId}`,
      consequence: tool.description,
    });
  }

  const browser = await launchBrowser();
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    if (input.sessionCookie) await context.addCookies([input.sessionCookie]);
    const page = await context.newPage();
    await page.goto(input.run.targetUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForSelector('body', { timeout: 15000 });
    const locator = page.locator(tool.locator).first();
    if (await locator.count() === 0) {
      throw new Error(`Anchor not found on live page: ${tool.locator}`);
    }
    const before = await page.evaluate(() => {
      const marker = document.querySelector('[data-berth-state]');
      return marker ? marker.getAttribute('data-berth-state') : null;
    });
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
              arguments: input.args ?? {},
              approved: tool.requiresApproval,
            }),
          },
        ],
      },
    };
    await context.close();
    return {
      jsonRpcRequest: request,
      jsonRpcResponse: response,
      activeStateId: tool.toStateId,
      screenshotDataUrl: `data:image/jpeg;base64,${image.toString('base64')}`,
    };
  } finally {
    await browser.close();
  }
}
