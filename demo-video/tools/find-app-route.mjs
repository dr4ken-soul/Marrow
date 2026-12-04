import { execFileSync } from 'node:child_process';
import { chromium } from '/root/Marrow/node_modules/playwright/index.mjs';
const base = execFileSync('/root/KiroCrew/.venv/bin/kirocrew', ['token', '--port', '5476'], { encoding: 'utf8' }).trim().split('\n').pop();
const token = new URL(base).searchParams.get('token') || '';
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForTimeout(9000);
const skip = page.getByRole('button', { name: /skip this version/i });
if (await skip.count()) { await skip.first().click().catch(() => {}); await page.waitForTimeout(2000); }
// find any link/entry pointing at the marrow-watcher app
const links = await page.evaluate(() => Array.from(document.querySelectorAll('a[href]')).map(a => a.getAttribute('href')).filter(h => h && /app|marrow|panel/i.test(h)).slice(0, 25));
console.log('candidate hrefs:', JSON.stringify(links));
const buttons = await page.evaluate(() => Array.from(document.querySelectorAll('button')).map(b => (b.innerText || b.getAttribute('aria-label') || '').trim()).filter(Boolean).slice(0, 40));
console.log('buttons:', JSON.stringify(buttons));
await browser.close();
