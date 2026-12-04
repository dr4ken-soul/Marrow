import { chromium } from '/root/Marrow/node_modules/playwright/index.mjs';
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
await page.goto('http://localhost:5476/', { waitUntil: 'domcontentloaded', timeout: 90000 });
await page.waitForTimeout(9000);
const body = await page.evaluate(() => document.body.innerText.slice(0, 1200));
console.log('--- visible text ---\n' + body);
const updateBtn = page.getByRole('button', { name: /skip this version/i });
console.log('skip button:', await updateBtn.count());
if (await updateBtn.count()) { await updateBtn.first().click().catch(() => {}); await page.waitForTimeout(2500); }
await page.screenshot({ path: '/root/Marrow/demo-video/analysis/kc-dash-1.png' });
console.log('shot 1 done');
await browser.close();
