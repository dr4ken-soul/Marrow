import type { Browser } from 'playwright';
import { launchBrowser } from './browser.ts';
import { slugify } from '../compiler/scxmlBuilder.ts';
import { randomUUID } from 'node:crypto';
import { assertResolvedAddressIsPublic, captureAriaSnapshot, captureScreenshot, extractAriaAnchors, extractDomStateHash, installNavigationGuard, validateTargetUrl } from './ariaExtractor.ts';
import { createBerthSession, resetBerthSessionState } from '../db/sqliteStore.ts';
import { generateArgumentValue } from '../verifier/pbtFuzzer.ts';
import type { AriaAnchor, CrawlResult, ObservedEdge, ObservedState } from '../types/index.ts';

interface QueueItem {
  path: string[];
  depth: number;
}

export interface CrawlOptions {
  maxDepth?: number;
  maxStates?: number;
  sessionCookie?: { name: string; value: string; url: string };
}

function titleFromMarker(marker: string, hash: string): string {
  return marker
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[-_]/g, ' ')
    .trim() || `State ${hash.slice(0, 6)}`;
}

/**
 * Monotonic entropy for generated argument values. Non-idempotent targets
 * reject duplicates (for example, an already registered container ID), so a
 * deterministic value would trap every replay after the first registration.
 */
let fillEntropy = 20261129;

async function clickAndSettle(
  page: import('playwright').Page,
  anchorId: string,
  anchors: Map<string, AriaAnchor>,
) {
  const anchor = anchors.get(anchorId);
  // Fill required controls with schema-valid values before probing. Otherwise
  // wizards can only discover their validation error, never their next state.
  for (const candidate of new Set(anchors.values())) {
    if (!candidate.formField?.required || candidate.disabled) continue;
    const roleMatches = page.locator(candidate.locator);
    const dataMatches = candidate.dataLocator ? page.locator(candidate.dataLocator) : null;
    const control = await roleMatches.count() === 1
      ? roleMatches.first()
      : dataMatches && await dataMatches.count() === 1
        ? dataMatches.first()
        : null;
    if (!control) continue; // The control belongs to a different state.
    fillEntropy += 1;
    const value = generateArgumentValue(candidate.formField.schema, fillEntropy);
    const tag = await control.evaluate((element) => element.tagName.toLowerCase());
    if (candidate.inputType === 'checkbox' || candidate.inputType === 'radio') {
      await control.setChecked(Boolean(value));
    } else if (tag === 'select') {
      await control.selectOption(String(value));
    } else {
      await control.fill(String(value));
    }
  }

  // Role + accessible-name is the portable contract for arbitrary web apps.
  // The Marrow data anchor is only a fallback for ambiguous or changed ARIA.
  const roleMatches = anchor?.locator ? page.locator(anchor.locator) : null;
  const dataMatches = anchor?.dataLocator
    ? page.locator(anchor.dataLocator)
    : page.locator(`[data-anchor-id="${anchorId}"]`);
  const target = roleMatches && await roleMatches.count() === 1
    ? roleMatches.first()
    : await dataMatches.count() === 1
      ? dataMatches.first()
      : null;
  if (!target) throw new Error(`Anchor not found during replay: ${anchor?.locator ?? anchorId}`);
  const nextState = anchor?.nextState ?? await target.getAttribute('data-next-state').catch(() => null);
  const before = await page.evaluate(() => {
    const marker = document.querySelector('[data-berth-state]');
    return marker ? marker.getAttribute('data-berth-state') : null;
  });
  await target.click({ timeout: 8000 });
  if (nextState) {
    // A declared destination that never appears is a hard replay failure:
    // continuing silently would click the next cached anchor behind an open
    // dialog or on the wrong page and produce a confusing timeout later.
    const reached = await page.waitForFunction(
      (expected) => document.querySelector('[data-berth-state]')?.getAttribute('data-berth-state') === expected,
      nextState,
      { timeout: 10000 },
    ).then(() => true, () => false);
    if (!reached) {
      throw new Error(`Replay did not reach declared state ${nextState} via anchor ${anchorId}`);
    }
  } else if (before) {
    await page.waitForFunction(
      (previous) => {
        const current = document.querySelector('[data-berth-state]')?.getAttribute('data-berth-state');
        return current !== undefined && current !== previous;
      },
      before,
      { timeout: 3000 },
    ).catch(() => undefined);
  }
  await page.waitForTimeout(200);
  return nextState;
}

async function replay(
  browser: Browser,
  url: string,
  path: string[],
  cookie?: CrawlOptions['sessionCookie'],
  sharedContext?: Awaited<ReturnType<Browser['newContext']>>,
  resetSession?: string,
  anchorMap: Map<string, AriaAnchor> = new Map(),
  allowPrivate = false,
) {
  const context = sharedContext ?? await browser.newContext({ viewport: { width: 1280, height: 800 } });
  if (cookie) await context.addCookies([cookie]);
  if (resetSession) await resetBerthSessionState(resetSession).catch(() => undefined);
  const page = await context.newPage();
  await installNavigationGuard(page);
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
  const landedUrl = validateTargetUrl(page.url());
  const specimenOrigin = new URL(process.env.MARROW_SPECIMEN_ORIGIN ?? 'http://localhost:3000').origin;
  await assertResolvedAddressIsPublic(landedUrl, landedUrl.origin === specimenOrigin);
  await page.waitForSelector('body', { timeout: 15000 });
  // DOMContentLoaded does not guarantee that async framework bundles have
  // hydrated their controls. Wait for the initial network burst before any
  // replay click; otherwise a click can be silently lost and the crawler
  // records a false self-loop. Long-lived connections must not block forever.
  await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => undefined);
  for (const anchorId of path) {
    await clickAndSettle(page, anchorId, anchorMap);
  }
  return { context, page, owned: !sharedContext };
}

export async function crawlTarget(targetUrl: string, options: CrawlOptions = {}): Promise<CrawlResult> {
  const url = validateTargetUrl(targetUrl);
  const specimenOriginUrl = new URL(process.env.MARROW_SPECIMEN_ORIGIN ?? 'http://localhost:3000');
  const allowPrivate = url.origin === specimenOriginUrl.origin;
  await assertResolvedAddressIsPublic(url, allowPrivate);
  const serverless = Boolean(process.env.MARROW_SERVERLESS_BROWSER);
  const maxDepth = options.maxDepth ?? (serverless ? 2 : 3);
  const maxStates = options.maxStates ?? (serverless ? 10 : 14);
  const browser = await launchBrowser();
  const specimenOrigin = process.env.MARROW_SPECIMEN_ORIGIN ?? 'http://localhost:3000';
  const isSpecimen = url.origin === new URL(specimenOrigin).origin;
  let sessionId: string | undefined;
  let effectiveCookie: CrawlOptions['sessionCookie'];
  if (options.sessionCookie) {
    effectiveCookie = options.sessionCookie;
    sessionId = options.sessionCookie.value;
  } else if (isSpecimen) {
    sessionId = randomUUID();
    await createBerthSession(sessionId).catch(() => undefined);
    effectiveCookie = { name: 'berth_session', value: sessionId, url: url.origin };
  }

  const sharedContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const states: ObservedState[] = [];
  const edges: ObservedEdge[] = [];
  const known = new Map<string, string>();
  const stateIds = new Set<string>();
  const anchorMap = new Map<string, AriaAnchor>();
  const queue: QueueItem[] = [{ path: [], depth: 0 }];

  try {
    while (queue.length > 0 && states.length < maxStates) {
      const item = queue.shift()!;
      // A queue item whose path cannot be replayed (for example, a target that
      // rejects a repeated action) is skipped: the edges INTO it remain and
      // the crawl must not die on one unreplayable path. The root item is the
      // exception: if the target itself cannot be loaded, the crawl must fail.
      let replayed: Awaited<ReturnType<typeof replay>>;
      try {
        replayed = await replay(browser, url.toString(), item.path, effectiveCookie, sharedContext, sessionId, anchorMap, allowPrivate);
      } catch (error) {
        if (states.length === 0) throw error;
        continue;
      }
      const { context, page } = replayed;
      try {
        const { hash, marker } = await extractDomStateHash(page);
        // A state is identified by its UI marker when the target declares one;
        // data-only differences (an extra table row) are not new UI states.
        const stateKey = marker ? `marker:${slugify(marker)}` : hash;
        const anchors: AriaAnchor[] = await extractAriaAnchors(page);
        for (const anchor of anchors) {
          if (!anchorMap.has(anchor.id)) anchorMap.set(anchor.id, anchor);
        }
        let uniqueId = known.get(stateKey);
        if (!uniqueId) {
          const baseId = slugify(marker || `State${states.length + 1}`);
          uniqueId = stateIds.has(baseId) ? `${baseId}${states.length + 1}` : baseId;
          known.set(stateKey, uniqueId);
          stateIds.add(uniqueId);
          states.push({
            id: uniqueId,
            domStateHash: hash,
            label: titleFromMarker(marker, hash),
            routeUrl: page.url(),
            ariaAnchors: anchors,
            ariaSnapshot: await captureAriaSnapshot(page),
            screenshotDataUrl: await captureScreenshot(page),
            isFinal: anchors.filter((anchor) => !anchor.disabled).length === 0,
          });
        }

        if (item.depth >= maxDepth) continue;

        const declared = anchors.some((anchor) => anchor.transitionIntent);
        const seenIntent = new Set<string>();
        const candidates = (declared ? anchors.filter((anchor) => anchor.transitionIntent) : anchors)
          .filter((anchor) => anchor.probeable !== false)
          .filter((anchor) => {
            const key = anchor.transitionIntent ?? anchor.name;
            if (seenIntent.has(key)) return false;
            seenIntent.add(key);
            return true;
          });

        const groups = new Map<string, AriaAnchor[]>();
        for (const anchor of candidates) {
          if (anchor.disabled) continue;
          if (anchor.isDestructive) {
            const guardedId = `${uniqueId}_Guard`;
            if (!states.some((state) => state.id === guardedId)) {
              known.set(`guard:${guardedId}`, guardedId);
              stateIds.add(guardedId);
              states.push({
                id: guardedId,
                domStateHash: `guard:${guardedId}`,
                label: `${uniqueId} guard confirmation`,
                routeUrl: page.url(),
                ariaAnchors: [],
                screenshotDataUrl: undefined,
                isFinal: true,
              });
            }
            edges.push({
              fromStateId: uniqueId,
              toStateId: guardedId,
              event: anchor.name,
              anchorId: anchor.id,
              requiresApproval: true,
              guardReason: anchor.guardReason,
            });
            continue;
          }
          const key = anchor.nextState ?? `probe:${anchor.id}`;
          groups.set(key, [...(groups.get(key) ?? []), anchor]);
        }

        for (const [targetKey, group] of groups) {
          const declaredTarget = targetKey.startsWith('probe:') ? undefined : targetKey;
          // Even a declared destination must be observed after a real replay.
          // Trusting data-next-state here created transitions for inert controls
          // and turned validation failures into false self-loops.
          const nextPath = [...item.path, group[0]!.id];
          let probe: Awaited<ReturnType<typeof replay>> | null = null;
          try {
            probe = await replay(browser, url.toString(), nextPath, effectiveCookie, sharedContext, sessionId, anchorMap, allowPrivate);
          } catch {
            continue;
          }
          try {
            const next = await extractDomStateHash(probe!.page);
            if (declaredTarget && slugify(next.marker) !== declaredTarget) continue;
            const nextStateKey = next.marker ? `marker:${slugify(next.marker)}` : next.hash;
            if (nextStateKey === stateKey) continue; // A no-op is not a transition.
            const existingId = known.get(nextStateKey);
            let targetId = existingId;
            if (!existingId && states.length < maxStates) {
              const nextStateId = slugify(next.marker || `State${states.length + 1}`);
              const uniqueNextId = stateIds.has(nextStateId) ? `${nextStateId}${states.length + 1}` : nextStateId;
              known.set(nextStateKey, uniqueNextId);
              stateIds.add(uniqueNextId);
              targetId = uniqueNextId;
              const nextAnchors = await extractAriaAnchors(probe!.page);
              for (const anchor of nextAnchors) {
                if (!anchorMap.has(anchor.id)) anchorMap.set(anchor.id, anchor);
              }
              states.push({
                id: uniqueNextId,
                domStateHash: next.hash,
                label: titleFromMarker(next.marker, next.hash),
                routeUrl: probe!.page.url(),
                ariaAnchors: nextAnchors,
                ariaSnapshot: await captureAriaSnapshot(probe!.page),
                screenshotDataUrl: await captureScreenshot(probe!.page),
                isFinal: nextAnchors.filter((item) => !item.disabled).length === 0,
              });
              queue.push({ path: nextPath, depth: item.depth + 1 });
            }
            if (targetId) {
              for (const anchor of group) {
                edges.push({
                  fromStateId: uniqueId,
                  toStateId: targetId,
                  event: anchor.name,
                  anchorId: anchor.id,
                  requiresApproval: false,
                });
              }
            }
          } finally {
            if (probe!.owned) await probe!.context.close().catch(() => undefined);
            else await probe!.page.close().catch(() => undefined);
          }
        }
      } finally {
        if (context !== sharedContext) await context.close().catch(() => undefined);
        else await page.close().catch(() => undefined);
      }
    }
  } finally {
    await sharedContext.close().catch(() => undefined);
    await browser.close().catch(() => undefined);
  }

  return {
    targetUrl: url.toString(),
    targetName: url.hostname === 'localhost' ? 'Berth' : url.hostname.replace(/^www\./, ''),
    states,
    edges,
  };
}
