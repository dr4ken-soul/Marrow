import type { Browser } from 'playwright';
import { launchBrowser } from './browser.ts';
import { slugify } from '../compiler/scxmlBuilder.ts';
import { randomUUID } from 'node:crypto';
import { assertResolvedAddressIsPublic, captureAriaSnapshot, captureScreenshot, extractAriaAnchors, extractDomStateHash, validateTargetUrl } from './ariaExtractor.ts';
import { createBerthSession, resetBerthSessionState } from '../db/sqliteStore.ts';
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

async function clickAndSettle(page: import('playwright').Page, anchorId: string) {
  const target = page.locator(`[data-anchor-id="${anchorId}"]`).first();
  if (!(await target.count())) return null;
  const nextState = await target.getAttribute('data-next-state').catch(() => null);
  const before = await page.evaluate(() => {
    const marker = document.querySelector('[data-berth-state]');
    return marker ? marker.getAttribute('data-berth-state') : null;
  });
  await target.click({ timeout: 8000 }).catch(() => undefined);
  if (nextState) {
    await page.waitForFunction(
      (expected) => document.querySelector('[data-berth-state]')?.getAttribute('data-berth-state') === expected,
      nextState,
      { timeout: 10000 },
    ).catch(() => undefined);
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
  allowPrivate = false,
) {
  const context = sharedContext ?? await browser.newContext({ viewport: { width: 1280, height: 800 } });
  if (cookie) await context.addCookies([cookie]);
  if (resetSession) await resetBerthSessionState(resetSession).catch(() => undefined);
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
  await assertResolvedAddressIsPublic(new URL(page.url()), allowPrivate);
  await page.waitForSelector('body', { timeout: 15000 });
  for (const anchorId of path) {
    await clickAndSettle(page, anchorId);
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
  const queue: QueueItem[] = [{ path: [], depth: 0 }];

  try {
    while (queue.length > 0 && states.length < maxStates) {
      const item = queue.shift()!;
      const { context, page } = await replay(browser, url.toString(), item.path, effectiveCookie, sharedContext, sessionId, allowPrivate);
      try {
        const { hash, marker } = await extractDomStateHash(page);
        const anchors: AriaAnchor[] = await extractAriaAnchors(page);
        let uniqueId = known.get(hash);
        if (!uniqueId) {
          const baseId = slugify(marker || `State${states.length + 1}`);
          uniqueId = stateIds.has(baseId) ? `${baseId}${states.length + 1}` : baseId;
          known.set(hash, uniqueId);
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
          const existing = declaredTarget ? states.find((state) => state.id === declaredTarget) : undefined;
          if (existing) {
            for (const anchor of group) {
              edges.push({
                fromStateId: uniqueId,
                toStateId: existing.id,
                event: anchor.name,
                anchorId: anchor.id,
                requiresApproval: false,
              });
            }
            continue;
          }

          const nextPath = [...item.path, group[0]!.id];
          let probe: Awaited<ReturnType<typeof replay>> | null = null;
          try {
            probe = await replay(browser, url.toString(), nextPath, effectiveCookie, sharedContext, sessionId, allowPrivate);
          } catch {
            continue;
          }
          try {
            const next = await extractDomStateHash(probe!.page);
            const existingId = known.get(next.hash);
            let targetId = existingId;
            if (!existingId && states.length < maxStates) {
              const nextStateId = slugify(next.marker || `State${states.length + 1}`);
              const uniqueNextId = stateIds.has(nextStateId) ? `${nextStateId}${states.length + 1}` : nextStateId;
              known.set(next.hash, uniqueNextId);
              stateIds.add(uniqueNextId);
              targetId = uniqueNextId;
              const nextAnchors = await extractAriaAnchors(probe!.page);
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
