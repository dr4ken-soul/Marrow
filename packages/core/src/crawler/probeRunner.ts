import type { Browser } from 'playwright';
import { launchBrowser } from './browser.ts';
import { slugify } from '../compiler/scxmlBuilder.ts';
import { randomUUID } from 'node:crypto';
import { captureScreenshot, extractAriaAnchors, extractDomStateHash, validateTargetUrl } from './ariaExtractor.ts';
import type { AriaAnchor, CrawlResult, ObservedEdge, ObservedState } from '../types/index.ts';

interface QueueItem {
  hash: string;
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

async function replay(
  browser: Browser,
  url: string,
  path: string[],
  cookie?: CrawlOptions['sessionCookie'],
  sharedContext?: Awaited<ReturnType<Browser['newContext']>>,
) {
  const context = sharedContext ?? await browser.newContext({ viewport: { width: 1280, height: 800 } });
  if (cookie) await context.addCookies([cookie]);
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
  await page.waitForSelector('body', { timeout: 15000 });
  for (const anchorId of path) {
    const target = page.locator(`[data-anchor-id="${anchorId}"]`).first();
    if (await target.count()) {
      await target.click({ timeout: 4000 }).catch(() => undefined);
      await page.waitForTimeout(600);
    }
  }
  return { context, page, owned: !sharedContext };
}

export async function crawlTarget(targetUrl: string, options: CrawlOptions = {}): Promise<CrawlResult> {
  const url = validateTargetUrl(targetUrl);
  const serverless = Boolean(process.env.MARROW_SERVERLESS_BROWSER);
  const maxDepth = options.maxDepth ?? (serverless ? 2 : 3);
  const maxStates = options.maxStates ?? (serverless ? 10 : 14);
  const browser = await launchBrowser();
  const specimenOrigin = process.env.MARROW_SPECIMEN_ORIGIN ?? 'http://localhost:3000';
  const effectiveCookie: CrawlOptions['sessionCookie'] = options.sessionCookie
    ?? (url.origin === new URL(specimenOrigin).origin
      ? { name: 'berth_session', value: randomUUID(), url: url.origin }
      : undefined);
  const makeCookie = (): CrawlOptions['sessionCookie'] => effectiveCookie
    ? { ...effectiveCookie, value: randomUUID() }
    : undefined;
  const sharedContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const states: ObservedState[] = [];
  const edges: ObservedEdge[] = [];
  const known = new Map<string, string>();
  const paths = new Map<string, string[]>();
  const queue: QueueItem[] = [{ hash: '', path: [], depth: 0 }];

  try {
    while (queue.length > 0 && states.length < maxStates) {
      const item = queue.shift()!;
      const { context, page } = await replay(browser, url.toString(), item.path, makeCookie(), sharedContext);
      try {
        const { hash, marker } = await extractDomStateHash(page);
        const anchors: AriaAnchor[] = await extractAriaAnchors(page);
        let uniqueId = known.get(hash);
        if (!uniqueId) {
          const baseId = slugify(marker || `State${states.length + 1}`);
          uniqueId = states.some((state) => state.id === baseId) ? `${baseId}${states.length + 1}` : baseId;
          known.set(hash, uniqueId);
          states.push({
            id: uniqueId,
            domStateHash: hash,
            label: titleFromMarker(marker, hash),
            routeUrl: page.url(),
            ariaAnchors: anchors,
            screenshotDataUrl: await captureScreenshot(page),
            isFinal: anchors.filter((anchor) => !anchor.disabled).length === 0,
          });
        }
        paths.set(uniqueId, item.path);

        if (item.depth >= maxDepth) continue;

        const declared = anchors.some((anchor) => anchor.transitionIntent);
        const seenIntent = new Set<string>();
        const candidates = (declared ? anchors.filter((anchor) => anchor.transitionIntent) : anchors)
          .filter((anchor) => {
            const key = anchor.transitionIntent ?? anchor.name;
            if (seenIntent.has(key)) return false;
            seenIntent.add(key);
            return true;
          });
        for (const anchor of candidates) {
          if (anchor.disabled) continue;
          if (anchor.isDestructive) {
            const guardedId = `${uniqueId}_Guard`;
            if (!states.some((state) => state.id === guardedId)) {
              known.set(`guard:${guardedId}`, guardedId);
              paths.set(guardedId, item.path);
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

          const nextPath = [...item.path, anchor.id];
          let probe: Awaited<ReturnType<typeof replay>> | null = null;
          try {
            probe = await replay(browser, url.toString(), nextPath, makeCookie(), sharedContext);
          } catch {
            continue;
          }
          try {
            const next = await extractDomStateHash(probe!.page);
            const existingId = known.get(next.hash);
            let targetId = existingId;
            if (!existingId && states.length < maxStates) {
              const nextStateId = slugify(next.marker || `State${states.length + 1}`);
              const uniqueNextId = states.some((state) => state.id === nextStateId)
                ? `${nextStateId}${states.length + 1}`
                : nextStateId;
              known.set(next.hash, uniqueNextId);
              targetId = uniqueNextId;
              paths.set(uniqueNextId, nextPath);
              const nextAnchors = await extractAriaAnchors(probe!.page);
              states.push({
                id: uniqueNextId,
                domStateHash: next.hash,
                label: titleFromMarker(next.marker, next.hash),
                routeUrl: probe!.page.url(),
                ariaAnchors: nextAnchors,
                screenshotDataUrl: await captureScreenshot(probe!.page),
                isFinal: nextAnchors.filter((item) => !item.disabled).length === 0,
              });
              queue.push({ hash: next.hash, path: nextPath, depth: item.depth + 1 });
            }
            if (targetId) {
              edges.push({
                fromStateId: uniqueId,
                toStateId: targetId,
                event: anchor.name,
                anchorId: anchor.id,
                requiresApproval: false,
              });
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
