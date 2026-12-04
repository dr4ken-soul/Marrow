import { execFileSync } from 'node:child_process';
import { chromium } from '/root/Marrow/node_modules/playwright/index.mjs';
const url = execFileSync('/root/KiroCrew/.venv/bin/kirocrew', ['token', '--port', '5476'], { encoding: 'utf8' }).trim().split('\n').pop();
console.log('token url host:', new URL(url).host, 'has token param:', url.includes('token='));
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForTimeout(10000);
console.log('--- visible text ---\n' + (await page.evaluate(() => document.body.innerText)).slice(0, 900));
const skip = page.getByRole('button', { name: /skip this version/i });
console.log('skip button:', await skip.count());
if (await skip.count()) { await skip.first().click().catch(() => {}); await page.waitForTimeout(2500); }
await page.screenshot({ path: '/root/Marrow/demo-video/analysis/kc-dash-2.png' });
console.log('shot saved');
await browser.close();
