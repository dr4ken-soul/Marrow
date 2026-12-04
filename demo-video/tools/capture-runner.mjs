import { chromium } from '/root/Marrow/node_modules/playwright/index.mjs';
import { mkdirSync, readdirSync, copyFileSync } from 'node:fs';
import path from 'node:path';
const OUT = '/root/Marrow/demo-video/assets/footage';
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });

async function record(name, run) {
  const dir = path.join(OUT, `_tmp_${name}`);
  mkdirSync(dir, { recursive: true });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1,
    recordVideo: { dir, size: { width: 1920, height: 1080 } } });
  const page = await context.newPage();
  try { await run(page); } catch (e) { console.log(`  ${name}: ${e.message}`); }
  await page.close(); await context.close();
  const files = readdirSync(dir).filter((f) => f.endsWith('.webm'));
  if (files.length) { copyFileSync(path.join(dir, files[0]), path.join(OUT, `${name}.webm`)); console.log(`  captured ${name}`); }
}

async function openWorkbench(page) {
  await page.goto('http://localhost:3000/workbench', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForSelector('text=COMPILE TARGET', { timeout: 30000 });
  await page.waitForTimeout(2500);
}

// Live execution of a non-guarded tool: the live page mutates and the observed state is reported.
await record('live-runner', async (page) => {
  await openWorkbench(page);
  const tool = page.getByRole('button', { name: /release_hold/, exact: false }).first();
  if (await tool.count()) await tool.click(); else console.log('  release_hold button not found');
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: 'RUN MCP TOOL' }).click();
  await page.waitForTimeout(9000);
});

// The trap: a guarded tool is refused, the dialog names selector and consequence, a human approves.
await record('guardrail-trap', async (page) => {
  await openWorkbench(page);
  const tool = page.getByRole('button', { name: /void_manifest/, exact: false }).first();
  if (await tool.count()) await tool.click(); else console.log('  void_manifest button not found');
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: 'RUN MCP TOOL' }).click();
  await page.waitForSelector('dialog.guardrail-dialog[open]', { timeout: 20000 }).catch(() => console.log('  dialog did not open'));
  await page.waitForTimeout(3000);
  const approve = page.getByRole('button', { name: 'APPROVE EXECUTION' });
  if (await approve.count()) { await approve.click(); } else console.log('  approve button not found');
  await page.waitForTimeout(6000);
});

await browser.close();
