import { launchBrowser } from '../crawler/browser.ts';
import type { Browser } from 'playwright';
import { assertResolvedAddressIsPublic, extractAriaAnchors, extractDomStateHash, installNavigationGuard, validateTargetUrl } from '../crawler/ariaExtractor.ts';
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
/**
 * Wait until the page's interactive surface stops changing.
 *
 * Two consecutive equal counts of the elements a target's controls are made
 * of means the framework finished rendering. A page that hydrates late is
 * caught; a static page returns after one extra poll.
 */
async function waitForReadyDom(page: import('playwright').Page): Promise<void> {
  // A target that renders its own state marker has told us it finished
  // hydrating. Waiting for it is what keeps the check off the "INITIALIZING"
  // frame, where the page shows a placeholder instead of the real surface.
  const marker = page.locator('[data-berth-state]').first();
  const ready = await marker.waitFor({ state: 'attached', timeout: 2500 }).then(() => true, () => false);
  if (ready) {
    await page.waitForTimeout(400);
    return;
  }
  await waitForStableDom(page);
}

async function waitForStableDom(page: import('playwright').Page): Promise<void> {
  const selector = '[data-anchor-id], button, a[href], input, select, textarea, '
    + '[role="button"], [role="link"], [role="textbox"], [role="combobox"], [role="checkbox"]';
  let previous = -1;
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const count = await page.locator(selector).count().catch(() => previous);
    if (count > 0 && count === previous) return;
    previous = count;
    await page.waitForTimeout(300);
  }
}

export async function checkDrift(run: CompiledRun, sharedBrowser?: Browser): Promise<DriftReport> {
  // Drift is judged against the state the target is CURRENTLY in. A compiled
  // statechart holds the anchors of every state (wizard inputs, modal
  // actions), and the live page shows one state at a time, so comparing the
  // union of all anchors against one page reports every wizard control as
  // "missing" even when nothing drifted.
  let expectedAnchors = run.states.find((state) => state.isInitial)?.ariaAnchors
    ?? run.states[0]?.ariaAnchors
    ?? [];
  const unique = new Map<string, DriftAnchor>();
  for (const anchor of expectedAnchors) {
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
    // A target renders its controls after its framework hydrates. Comparing
    // anchors before that reports every control as missing, which is drift
    // fiction rather than drift. Wait for the DOM to stop changing instead of
    // for the network to go quiet: a keep-alive connection never reaches
    // networkidle, and a 10s timeout per run makes a sweep far too slow.
    await waitForReadyDom(page);
    live = await extractAriaAnchors(page);
    const observed = await extractDomStateHash(page);
    const liveState = run.states.find((state) => state.id === observed.marker)
      ?? run.states.find((state) => state.domStateHash === observed.hash);
    if (liveState) {
      expectedAnchors = liveState.ariaAnchors;
      unique.clear();
      for (const anchor of expectedAnchors) {
        if (!unique.has(anchor.id)) {
          unique.set(anchor.id, { id: anchor.id, name: anchor.name, role: anchor.role, present: false });
        }
      }
    }
    await context.close();
  } catch (cause) {
    error = cause instanceof Error ? cause.message : 'Could not load the target for drift detection';
  } finally {
    if (ownsBrowser) await browser.close();
  }

  if (live.length === 0 && !error) {
    // Nothing interactive was found: the page did not render, so this is an
    // inconclusive check rather than a target that lost every control.
    error = 'No interactive anchors were found on the live target';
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
