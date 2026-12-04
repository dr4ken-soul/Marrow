import { execFileSync } from 'node:child_process';
import { chromium } from '/root/Marrow/node_modules/playwright/index.mjs';
const base = execFileSync('/root/KiroCrew/.venv/bin/kirocrew', ['token', '--port', '5476'], { encoding: 'utf8' }).trim().split('\n').pop();
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForTimeout(9000);
const skip = page.getByRole('button', { name: /skip this version/i });
if (await skip.count()) { await skip.first().click().catch(() => {}); await page.waitForTimeout(2000); }
const expand = page.getByRole('button', { name: /expand sidebar/i });
if (await expand.count()) { await expand.first().click().catch(() => {}); await page.waitForTimeout(2500); }
console.log('--- sidebar text ---\n' + (await page.evaluate(() => document.body.innerText)).slice(0, 700));
// look for an Apps entry in the sidebar
for (const label of ['Apps', 'App Store', 'Marrow Watcher', 'marrow-watcher']) {
  const el = page.getByText(label, { exact: false }).first();
  console.log(label, 'count:', await el.count());
}
await page.screenshot({ path: '/root/Marrow/demo-video/analysis/kc-sidebar.png' });
await browser.close();
