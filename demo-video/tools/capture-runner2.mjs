import { chromium } from '/root/Marrow/node_modules/playwright/index.mjs';
import { mkdirSync, readdirSync, copyFileSync } from 'node:fs';
import path from 'node:path';
const OUT = '/root/Marrow/demo-video/assets/footage';
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const dir = path.join(OUT, '_tmp_live');
mkdirSync(dir, { recursive: true });
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1,
  recordVideo: { dir, size: { width: 1920, height: 1080 } } });
const page = await context.newPage();
await page.goto('http://localhost:3000/workbench', { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForSelector('text=COMPILE TARGET', { timeout: 30000 });
await page.waitForTimeout(2500);
const tab = page.getByRole('tab', { name: /live runner/i }).first();
if (await tab.count()) { await tab.click(); console.log('tab clicked'); } else console.log('no tab');
await page.waitForTimeout(900);
const select = page.locator('select').last();
const options = await select.locator('option').allTextContents();
console.log('options', options.join(','));
await select.selectOption({ label: 'release_hold' }).catch(async () => { await select.selectOption('release_hold'); });
await page.waitForTimeout(700);
await page.getByRole('button', { name: 'RUN MCP TOOL' }).click();
await page.waitForTimeout(11000);
await page.close(); await context.close();
const files = readdirSync(dir).filter((f) => f.endsWith('.webm'));
if (files.length) { copyFileSync(path.join(dir, files[0]), path.join(OUT, 'live-runner.webm')); console.log('captured live-runner'); }
await browser.close();
