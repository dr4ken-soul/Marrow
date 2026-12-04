import { launchBrowser } from '../crawler/browser.ts';
import type { Browser } from 'playwright';
import { assertResolvedAddressIsPublic, extractAriaAnchors, installNavigationGuard, validateTargetUrl } from '../crawler/ariaExtractor.ts';
import type { AriaAnchor, CompiledRun } from '../types/index.ts';

export interface DriftAnchor {
  id: string;
  name: string;
  role: string;
  present: boolean;
}

export interface DriftReport {
  checkedAt: string;
  runId: string;
  targetUrl: string;
  checkedAnchors: number;
  missingAnchors: DriftAnchor[];
  drifted: boolean;
  summary: string;
  error?: string;
}

function normalize(value: string): string {
  return value.replace(/\s+/g, ' ').trim().toLowerCase();
}

/**
 * Compares the live accessibility tree of the target with the anchors that
 * were compiled into the statechart.
 *
 * A compiled anchor is considered present when the live page exposes an
 * element with the same role and accessible name, or the same stable
 * `data-anchor-id`. Anything else is a real UI drift.
 */
export async function checkDrift(run: CompiledRun, sharedBrowser?: Browser): Promise<DriftReport> {
  const anchors = run.states.flatMap((state) => state.ariaAnchors);
  const unique = new Map<string, DriftAnchor>();
  for (const anchor of anchors) {
    if (!unique.has(anchor.id)) {
      unique.set(anchor.id, { id: anchor.id, name: anchor.name, role: anchor.role, present: false });
    }
  }

  const specimenOrigin = process.env.MARROW_SPECIMEN_ORIGIN ?? 'http://localhost:3000';
  const target = validateTargetUrl(run.targetUrl);
  const allowPrivate = target.origin === new URL(specimenOrigin).origin;
  await assertResolvedAddressIsPublic(target, allowPrivate);

  let live: AriaAnchor[] = [];
  let error: string | undefined;
  const browser = sharedBrowser ?? await launchBrowser();
  const ownsBrowser = !sharedBrowser;
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await installNavigationGuard(page);
    await page.goto(target.toString(), { waitUntil: 'domcontentloaded', timeout: 20000 });
    const landedUrl = validateTargetUrl(page.url());
    await assertResolvedAddressIsPublic(landedUrl, landedUrl.origin === new URL(specimenOrigin).origin);
    await page.waitForSelector('body', { timeout: 15000 });
    live = await extractAriaAnchors(page);
    await context.close();
  } catch (cause) {
    error = cause instanceof Error ? cause.message : 'Could not load the target for drift detection';
  } finally {
    if (ownsBrowser) await browser.close();
  }

  const liveByRoleAndName = new Set(live.map((anchor) => `${anchor.role}|${normalize(anchor.name)}`));
  const liveByDataId = new Set(live.map((anchor) => anchor.dataLocator).filter(Boolean) as string[]);

  const missing: DriftAnchor[] = [];
  for (const anchor of unique.values()) {
    const byName = liveByRoleAndName.has(`${anchor.role}|${normalize(anchor.name)}`);
    const byDataId = anchor.id.startsWith('anchor-')
      ? false
      : liveByDataId.has(`[data-anchor-id="${anchor.id}"]`);
    anchor.present = byName || byDataId;
    if (!anchor.present) missing.push(anchor);
  }

  return {
    checkedAt: new Date().toISOString(),
    runId: run.id,
    targetUrl: run.targetUrl,
    checkedAnchors: unique.size,
    missingAnchors: missing,
    drifted: missing.length > 0,
    summary: error
      ? `Drift check could not read the target: ${error}`
      : missing.length === 0
        ? `All ${unique.size} compiled anchors are still present`
        : `${missing.length} of ${unique.size} compiled anchors are missing from the live target`,
    error,
  };
}

/**
 * Runs the drift check for a batch of compiled runs with a single browser.
 *
 * The Crew cron checks every compiled target, and launching one browser per
 * run would be slow enough to time out the cron window.
 */
export async function checkDriftForRuns(runs: CompiledRun[]): Promise<DriftReport[]> {
  const browser = await launchBrowser();
  try {
    const reports: DriftReport[] = [];
    for (const run of runs) {
      reports.push(await checkDrift(run, browser));
    }
    return reports;
  } finally {
    await browser.close();
  }
}
