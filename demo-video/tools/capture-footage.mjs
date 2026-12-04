/**
 * capture-footage.mjs - record real Marrow product footage for the demo film.
 *
 * Every clip is a real browser session against the running app. Output is
 * 1920x1080 webm (converted to mp4 by the caller).
 */
import { chromium } from '/root/Marrow/node_modules/playwright/index.mjs';
import { mkdirSync, readdirSync, renameSync, copyFileSync } from 'node:fs';
import path from 'node:path';

const OUT = '/root/Marrow/demo-video/assets/footage';
mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE_URL ?? 'http://localhost:3000';

const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--force-device-scale-factor=1'] });

async function record(name, run) {
  const dir = path.join(OUT, `_tmp_${name}`);
  mkdirSync(dir, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    recordVideo: { dir, size: { width: 1920, height: 1080 } },
  });
  const page = await context.newPage();
  try {
    await run(page);
  } catch (error) {
    console.log(`  clip ${name} issue: ${error.message}`);
  }
  await page.close();
  await context.close();
  const files = readdirSync(dir).filter((f) => f.endsWith('.webm'));
  if (files.length) {
    const target = path.join(OUT, `${name}.webm`);
    copyFileSync(path.join(dir, files[0]), target);
    console.log(`  captured ${name}.webm`);
  }
  for (const f of readdirSync(dir)) renameSync(path.join(dir, f), path.join(dir, `${f}.bak`));
}

const shot = async (page) => page.screenshot({ path: path.join(OUT, `still-${Date.now()}.png`) });

// 1. Hero dissector: state pill -> ARIA anchor -> SCXML edge -> MCP preview sync
await record('hero-dissector', async (page) => {
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(2500);
  const pills = page.locator('[data-testid="state-pill"], button:has-text("ManifestDraft"), button:has-text("HoldReleaseModal")');
  const count = await pills.count();
  for (let i = 0; i < Math.min(3, count); i += 1) {
    await pills.nth(i).click().catch(() => {});
    await page.waitForTimeout(1400);
  }
  await page.waitForTimeout(1200);
});

// 2. Berth specimen: inspect a manifest, then the register wizard
await record('specimen-wizard', async (page) => {
  await page.goto(`${BASE}/specimen`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-berth-state]', { timeout: 15000 });
  await page.waitForTimeout(1200);
  await page.locator('[data-anchor-id="inspect-MRDW4821930"]').click().catch(() => {});
  await page.waitForTimeout(1600);
  await page.locator('[data-anchor-id="close-inspect"]').click().catch(() => {});
  await page.waitForTimeout(1000);
  await page.locator('[data-anchor-id="register-manifest"]').click().catch(() => {});
  await page.waitForTimeout(1400);
  await page.locator('[data-anchor-id="input-container-id"]').fill('TEST1234567').catch(() => {});
  await page.locator('[data-anchor-id="input-vessel"]').fill('Northbound Kestrel').catch(() => {});
  await page.locator('[data-anchor-id="input-weight"]').fill('18.4').catch(() => {});
  await page.waitForTimeout(700);
  await page.locator('[data-anchor-id="wizard-continue"]').click().catch(() => {});
  await page.waitForTimeout(1600);
});

// 3. Workbench: an existing compiled run on screen, then a fresh compile starts
await record('workbench-compile', async (page) => {
  await page.goto(`${BASE}/workbench`, { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(3000);
  const compile = page.getByRole('button', { name: /compile/i }).first();
  if (await compile.count()) {
    await compile.click().catch(() => {});
    await page.waitForTimeout(9000);
  }
});

// 4. Live MCP runner: execute a guarded-free tool and watch the live page mutate
await record('live-runner', async (page) => {
  await page.goto(`${BASE}/workbench`, { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(2500);
  const tab = page.getByRole('tab', { name: /live runner/i }).first();
  if (await tab.count()) { await tab.click().catch(() => {}); await page.waitForTimeout(1200); }
  const run = page.getByRole('button', { name: /run mcp/i }).first();
  if (await run.count()) { await run.click().catch(() => {}); await page.waitForTimeout(7000); }
});

// 5. Guardrail: the destructive tool is blocked, then approved with the token
await record('guardrail-trap', async (page) => {
  await page.goto(`${BASE}/workbench`, { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(2500);
  const tab = page.getByRole('tab', { name: /live runner/i }).first();
  if (await tab.count()) { await tab.click().catch(() => {}); await page.waitForTimeout(1000); }
  const select = page.locator('select').first();
  if (await select.count()) {
    const options = await select.locator('option').allTextContents();
    const idx = options.findIndex((o) => /void/i.test(o));
    if (idx >= 0) await select.selectOption({ index: idx }).catch(() => {});
    await page.waitForTimeout(600);
  }
  const run = page.getByRole('button', { name: /run mcp/i }).first();
  if (await run.count()) { await run.click().catch(() => {}); await page.waitForTimeout(3500); }
  const token = page.locator('input[placeholder*="VOID" i], input[name*="token" i]').first();
  if (await token.count()) { await token.fill('VOID').catch(() => {}); await page.waitForTimeout(400); }
  const approve = page.getByRole('button', { name: /approve|confirm|execute/i }).first();
  if (await approve.count()) { await approve.click().catch(() => {}); await page.waitForTimeout(5000); }
});

// 6. Export inspector: the generated MCP bundle
await record('exports', async (page) => {
  const runs = await fetch(`${BASE}/api/runs`).then((r) => r.json());
  const run = (runs.runs ?? []).find((r) => r.status === 'ready') ?? runs.runs?.[0];
  await page.goto(`${BASE}/exports/${run.id}`, { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(2500);
  const files = ['server.ts', 'statechart.scxml', 'plugin.json', 'pbt.test.ts'];
  for (const file of files) {
    const item = page.getByText(file, { exact: true }).first();
    if (await item.count()) { await item.click().catch(() => {}); await page.waitForTimeout(1100); }
  }
});

await browser.close();
console.log('footage in', OUT);
