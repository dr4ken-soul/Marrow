import { execFileSync } from 'node:child_process';
import { chromium } from '/root/Marrow/node_modules/playwright/index.mjs';
const base = execFileSync('/root/KiroCrew/.venv/bin/kirocrew', ['token', '--port', '5476'], { encoding: 'utf8' }).trim().split('\n').pop();
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForTimeout(9000);
const skip = page.getByRole('button', { name: /skip this version/i });
if (await skip.count()) { await skip.first().click().catch(() => {}); await page.waitForTimeout(2000); }
const apps = page.getByText('Apps', { exact: true }).first();
if (await apps.count()) { await apps.click().catch(() => {}); await page.waitForTimeout(4000); }
console.log('--- apps view ---\n' + (await page.evaluate(() => document.body.innerText)).slice(0, 900));
const card = page.getByText('marrow-watcher', { exact: false }).first();
console.log('marrow-watcher entries:', await card.count());
if (await card.count()) { await card.click().catch(() => {}); await page.waitForTimeout(6000); }
console.log('--- after click ---\n' + (await page.evaluate(() => document.body.innerText)).slice(0, 900));
await page.screenshot({ path: '/root/Marrow/demo-video/analysis/kc-app-panel.png' });
console.log('panel shot saved');
await browser.close();
