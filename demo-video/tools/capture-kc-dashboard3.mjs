import { execFileSync } from 'node:child_process';
import { chromium } from '/root/Marrow/node_modules/playwright/index.mjs';
const base = execFileSync('/root/KiroCrew/.venv/bin/kirocrew', ['token', '--port', '5476'], { encoding: 'utf8' }).trim().split('\n').pop();
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForTimeout(10000);
const skip = page.getByRole('button', { name: /skip this version/i });
if (await skip.count()) { await skip.first().click().catch(() => {}); await page.waitForTimeout(2500); }
await page.screenshot({ path: '/root/Marrow/docs/screenshots/kiro-crew-marrow-watcher-dashboard.png' });
console.log('dashboard captured');
await browser.close();
