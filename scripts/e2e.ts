import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import JSZip from 'jszip';

const BASE = process.env.BASE_URL ?? 'http://localhost:3000';
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const results: string[] = [];

async function check(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    results.push(`PASS ${name}`);
    console.log(`PASS ${name}`);
  } catch (error) {
    results.push(`FAIL ${name}: ${error instanceof Error ? error.message : String(error)}`);
    console.error(`FAIL ${name}`, error);
    process.exitCode = 1;
  }
}

const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();

await check('landing hero synchronizes state pills, ARIA anchor and MCP call', async () => {
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForSelector('[data-testid="dissector-toolbar"]', { timeout: 20000 });
  const pause = page.getByRole('button', { name: 'Pause automatic state tour' });
  if (await pause.count()) await pause.click();
  const before = await page.locator('[data-testid="dissector-toolbar"]').innerText();
  const pills = page.locator('[aria-label="Berth compiled states"] button');
  assert.ok(await pills.count() >= 2, 'expected compiled state pills');
  await pills.nth(1).click();
  await page.waitForTimeout(250);
  const after = await page.locator('[data-testid="dissector-toolbar"]').innerText();
  assert.notEqual(before, after);
  assert.ok((await page.locator('[data-testid="hero-anchor"]').innerText()).length > 0);
  assert.ok((await page.locator('[data-testid="hero-tool"]').innerText()).length > 0);
});

await check('dissector auto-advances and pauses on request', async () => {
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForSelector('[data-testid="dissector-toolbar"]', { timeout: 20000 });
  await page.waitForSelector('[data-testid="tour-cursor"]', { timeout: 20000 });
  const initial = await page.locator('[data-testid="dissector-toolbar"]').innerText();
  const cursor = page.locator('[data-testid="tour-cursor"]');
  assert.equal(await cursor.count(), 1, 'expected synthetic tour cursor');
  const cursorBefore = await cursor.boundingBox();
  await page.waitForTimeout(3400);
  const cursorAfter = await cursor.boundingBox();
  assert.ok(cursorBefore && cursorAfter && cursorBefore.y !== cursorAfter.y, 'tour cursor did not move to the next state');
  const advanced = await page.locator('[data-testid="dissector-toolbar"]').innerText();
  assert.notEqual(initial, advanced, 'auto tour did not advance');
  await page.getByRole('button', { name: 'Pause automatic state tour' }).click();
  const paused = await page.locator('[data-testid="dissector-toolbar"]').innerText();
  await page.waitForTimeout(3200);
  assert.equal(await page.locator('[data-testid="dissector-toolbar"]').innerText(), paused, 'paused tour still advanced');
});

await check('Berth register manifest wizard writes real DOM state', async () => {
  await page.goto(`${BASE}/specimen`, { waitUntil: 'domcontentloaded' });
  await page.click('[data-anchor-id="register-manifest"]');
  await page.waitForFunction(() => document.querySelector('[data-berth-state]')?.getAttribute('data-berth-state') === 'ManifestWizardStep1');
  await page.fill('[data-anchor-id="input-container-id"]', 'TEST1234567');
  await page.fill('[data-anchor-id="input-vessel"]', 'Test Vessel');
  await page.fill('[data-anchor-id="input-weight"]', '12.5');
  await page.click('[data-anchor-id="wizard-continue"]');
  await page.waitForFunction(() => document.querySelector('[data-berth-state]')?.getAttribute('data-berth-state') === 'ManifestWizardStep2');
  await page.click('[data-anchor-id="submit-manifest"]');
  await page.waitForFunction(() => document.querySelector('[data-berth-state]')?.getAttribute('data-berth-state') === 'LedgerView');
  assert.ok((await page.locator('body').innerText()).includes('TEST1234567'));
});

await check('Berth hold release requires inspector note', async () => {
  await page.click('[data-anchor-id="inspect-GLNX7014458"]');
  await page.waitForFunction(() => document.querySelector('[data-berth-state]')?.getAttribute('data-berth-state') === 'ClearanceInspect');
  await page.click('[data-anchor-id="open-release"]');
  await page.waitForFunction(() => document.querySelector('[data-berth-state]')?.getAttribute('data-berth-state') === 'HoldReleaseModal');
  await page.click('[data-anchor-id="confirm-release"]');
  await page.waitForSelector('[role="alert"]');
  await page.fill('[data-anchor-id="input-inspector-note"]', 'Inspected and cleared by officer');
  await page.click('[data-anchor-id="confirm-release"]');
  await page.waitForFunction(() => document.querySelector('[data-berth-state]')?.getAttribute('data-berth-state') === 'LedgerView');
  const row = page.locator('tr', { hasText: 'GLNX7014458' });
  assert.ok((await row.innerText()).includes('Cleared'));
});

let runId = '';
await check('workbench performs live compile and PBT', async () => {
  const compiledResponse = await fetch(`${BASE}/api/compile`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ targetUrl: 'berth' }),
  });
  assert.equal(compiledResponse.status, 202);
  const compiledResult = await compiledResponse.json();
  assert.ok(compiledResult.jobId, 'expected a compile job id');
  const stages = new Set<string>();
  for (let attempt = 0; attempt < 180; attempt += 1) {
    const statusResponse = await fetch(`${BASE}/api/compile?jobId=${encodeURIComponent(compiledResult.jobId)}`);
    const statusData = await statusResponse.json() as { status?: string; runId?: string | null; error?: string | null };
    if (statusData.status) stages.add(statusData.status);
    if (statusData.status === 'ready' && statusData.runId) { runId = statusData.runId; break; }
    if (statusData.status === 'error') throw new Error(statusData.error ?? 'compile failed');
    await page.waitForTimeout(1000);
  }
  assert.ok(runId, 'compile job did not finish');
  await page.goto(`${BASE}/workbench?runId=${runId}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelectorAll('.react-flow__node').length >= 3, undefined, { timeout: 30000 });
  assert.ok(await page.locator('.react-flow__node').count() >= 3);
  const run = await fetch(`${BASE}/api/runs/${runId}`).then((response) => response.json());
  assert.ok(run.states.length >= 5, `expected 5+ states, got ${run.states.length}`);
  assert.ok(run.tools.some((tool: { name: string }) => tool.name === 'void_manifest'), 'missing void_manifest tool');
  assert.equal(run.pbtReport.passed, true);
  assert.equal(new Set(run.tools.map((tool: { name: string }) => tool.name)).size, run.tools.length, 'MCP tool names must be unique');
  assert.equal(run.transitions.some((transition: { fromStateId: string; toStateId: string }) => transition.fromStateId === transition.toStateId), false, 'no-op self transitions must not be compiled');
  assert.ok(run.states.some((state: { id: string }) => state.id === 'ManifestWizardStep2'), 'required-field probing must reach Wizard Step 2');
  assert.ok(run.tools.some((tool: { name: string }) => tool.name === 'submit_manifest'), 'missing submit_manifest tool');
  const continueTool = run.tools.find((tool: { name: string }) => tool.name === 'continue');
  assert.ok(continueTool, 'missing wizard_continue tool');
  assert.equal(continueTool.inputSchema.properties.containerId.pattern, '[A-Z]{4}[0-9]{7}');
  assert.equal(continueTool.inputSchema.properties.vessel.type, 'string');
  assert.equal(continueTool.inputSchema.properties.weightTons.type, 'number');
  assert.ok(continueTool.inputSchema.properties.weightTons.minimum > 0);
  assert.ok(continueTool.inputSchema.required.includes('containerId'));
  assert.ok(continueTool.inputSchema.required.includes('vessel'));
  assert.ok(continueTool.inputSchema.required.includes('weightTons'));
  assert.equal(continueTool.argumentLocators.weightTons.dataLocator, '[data-anchor-id="input-weight"]');
});

await check('guardrail blocks void_manifest with 409 and approves with token', async () => {
  if (!runId) {
    const runs = await fetch(`${BASE}/api/runs`).then((response) => response.json());
    runId = runs.runs.find((item: { stateCount: number }) => item.stateCount >= 5)?.id ?? '';
    assert.ok(runId, 'no compiled run available');
  }
  const berth = await context.newPage();
  await berth.goto(`${BASE}/specimen`, { waitUntil: 'domcontentloaded' });
  await berth.waitForLoadState('networkidle', { timeout: 15000 });
  await berth.click('[data-anchor-id="inspect-MRDW4821930"]');
  await berth.waitForFunction(() => document.querySelector('[data-berth-state]')?.getAttribute('data-berth-state') === 'ClearanceInspect');
  const cookies = await context.cookies(`${BASE}/specimen`);
  const cookie = cookies.find((item) => item.name === 'berth_session');
  assert.ok(cookie, 'missing berth session cookie');
  const blocked = await fetch(`${BASE}/api/runs/${runId}/execute`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: `berth_session=${cookie!.value}` },
    body: JSON.stringify({ toolName: 'void_manifest', args: {} }),
  });
  assert.equal(blocked.status, 409);
  const detail = await blocked.json();
  assert.equal(detail.code, 'GUARDRAIL_APPROVAL_REQUIRED');
  const approved = await fetch(`${BASE}/api/runs/${runId}/execute`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: `berth_session=${cookie!.value}` },
    body: JSON.stringify({ toolName: 'void_manifest', args: {}, approvalToken: 'VOID' }),
  });
  assert.equal(approved.status, 200);
  const payload = await approved.json();
  assert.equal(payload.jsonRpcResponse.jsonrpc, '2.0');
  assert.equal(payload.activeStateId, 'VoidManifestConfirm', 'guarded click must reach the real confirmation state');
  const resultText = payload.jsonRpcResponse.result?.content?.[0]?.text ?? '{}';
  assert.equal(JSON.parse(resultText).observedState, 'VoidManifestConfirm');
  await berth.close();
});

await check('export zip contains the generated bundle', async () => {
  const response = await fetch(`${BASE}/api/exports/${runId}/download`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type') ?? '', /application\/zip/);
  const zip = await JSZip.loadAsync(await response.arrayBuffer());
  for (const name of ['server.ts', 'statechart.scxml', 'spec.ears.md', 'pbt.test.ts', 'plugin.json']) {
    assert.ok(zip.file(name), `missing ${name}`);
  }
});

await check('workbench click targets show pointer cursor and inspector scrollbars are visually hidden', async () => {
  await page.goto(`${BASE}/workbench?runId=${runId}`, { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle', { timeout: 15000 });
  const runnerTab = page.getByRole('tab', { name: 'Live Runner' });
  const cursor = await runnerTab.evaluate((element) => getComputedStyle(element).cursor);
  assert.equal(cursor, 'pointer', 'Live Runner tab should signal clickability');
  await runnerTab.click();
  const runButton = page.getByRole('button', { name: 'RUN MCP TOOL' });
  assert.equal(await runButton.evaluate((element) => getComputedStyle(element).cursor), 'pointer');
  const scrollRegion = page.locator('[data-testid="inspector-scroll-region"]');
  assert.equal(await scrollRegion.evaluate((element) => getComputedStyle(element).scrollbarWidth), 'none');
});

await check('workbench controls expose pointer affordance and hide scrollbar chrome', async () => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const runs = await fetch(`${BASE}/api/runs`).then((response) => response.json());
  const compiled = runs.runs.reduce((best: { stateCount: number; id: string } | null, item: { stateCount: number; id: string }) => (!best || item.stateCount > best.stateCount ? item : best), null);
  assert.ok(compiled, 'no compiled run available');
  await page.goto(`${BASE}/workbench?runId=${compiled.id}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForSelector('button', { timeout: 20000 });
  const cursorReport = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button')) as HTMLButtonElement[];
    const offenders = buttons
      .filter((button) => !button.disabled && getComputedStyle(button).cursor !== 'pointer')
      .map((button) => (button.innerText || button.getAttribute('aria-label') || 'button').slice(0, 40));
    return { total: buttons.length, offenders };
  });
  assert.deepEqual(cursorReport.offenders, [], `buttons without pointer cursor: ${cursorReport.offenders.join(', ')}`);
  const scrollbarReport = await page.evaluate(() => {
    const container = document.querySelector('.overscroll-contain') as HTMLElement | null;
    return {
      document: getComputedStyle(document.documentElement).scrollbarWidth,
      container: container ? getComputedStyle(container).scrollbarWidth : 'missing',
    };
  });
  assert.equal(scrollbarReport.document, 'none');
  assert.equal(scrollbarReport.container, 'none');
});

await check('scroll reveal animates sections and stat counters settle on real values', async () => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  const proof = page.locator('[data-testid="reveal-proof"]');
  const before = Number(await proof.evaluate((element) => getComputedStyle(element).opacity));
  assert.ok(before < 1, `expected hidden reveal before scroll, got ${before}`);
  await proof.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => {
    const element = document.querySelector('[data-testid="reveal-proof"]');
    return element ? Number(getComputedStyle(element).opacity) > 0.95 : false;
  }, undefined, { timeout: 5000 });
  const after = Number(await proof.evaluate((element) => getComputedStyle(element).opacity));
  assert.ok(after > 0.95, `expected revealed section after scroll, got ${after}`);
  const stat = page.locator('[data-testid="stat-counter"]').first();
  await stat.scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  assert.ok(Number(await stat.innerText()) > 0, 'expected real stat counter value');
});

for (const width of [375, 768, 1440]) {
  await check(`responsive layout at ${width}px has no horizontal overflow`, async () => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.waitForTimeout(300);
    const metrics = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
    assert.ok(metrics.scrollWidth <= metrics.innerWidth + 1, `scrollWidth ${metrics.scrollWidth} > ${metrics.innerWidth}`);
  });
}

await check('reduced-motion context renders the landing page', async () => {
  const reduced = await browser.newContext({ reducedMotion: 'reduce' });
  const reducedPage = await reduced.newPage();
  await reducedPage.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  assert.ok((await reducedPage.locator('h1').innerText()).includes('COMPILE ANY WEB UI'));
  await reducedPage.waitForSelector('[data-testid="dissector-toolbar"]', { timeout: 20000 });
  assert.equal(await reducedPage.getByRole('button', { name: 'Play automatic state tour' }).count(), 1);
  const reducedInitial = await reducedPage.locator('[data-testid="dissector-toolbar"]').innerText();
  await reducedPage.waitForTimeout(3200);
  assert.equal(await reducedPage.locator('[data-testid="dissector-toolbar"]').innerText(), reducedInitial, 'reduced-motion tour should not autoplay');
  await reduced.close();
});

await browser.close();
console.log(`E2E SUMMARY: ${results.filter((line) => line.startsWith('PASS')).length}/${results.length} passed`);
