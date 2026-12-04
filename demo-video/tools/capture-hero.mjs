import { chromium } from '/root/Marrow/node_modules/playwright/index.mjs';
import { mkdirSync, readdirSync, copyFileSync } from 'node:fs';
import path from 'node:path';
const OUT = '/root/Marrow/demo-video/assets/footage';
mkdirSync(path.join(OUT, '_tmp_hero'), { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1,
  recordVideo: { dir: path.join(OUT, '_tmp_hero'), size: { width: 1920, height: 1080 } } });
const page = await context.newPage();
await page.goto('http://localhost:3000/', { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForSelector('[data-testid="dissector-toolbar"]', { timeout: 30000 });
await page.waitForSelector('[data-testid="tour-cursor"]', { timeout: 20000 });
await page.waitForTimeout(1500);
const pause = page.getByRole('button', { name: 'Pause automatic state tour' });
if (await pause.count()) await pause.click();
const pills = page.locator('[aria-label="Berth compiled states"] button');
console.log('pills', await pills.count());
for (let i = 0; i < await pills.count(); i += 1) {
  await pills.nth(i).click().catch(() => {});
  await page.waitForTimeout(1300);
}
await page.waitForTimeout(1500);
await page.close();
await context.close();
const files = readdirSync(path.join(OUT, '_tmp_hero')).filter((f) => f.endsWith('.webm'));
if (files.length) {
  copyFileSync(path.join(OUT, '_tmp_hero', files[0]), path.join(OUT, 'hero-dissector.webm'));
  console.log('captured hero-dissector.webm');
}
await browser.close();
