// Capture the Marrow Watcher page inside the Kiro Crew dashboard.
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';

const raw = await readFile('/root/.kiro/crew/token.txt', 'utf8');
const signIn = raw.match(/https?:\/\/[^\s]+/)?.[0];
if (!signIn) throw new Error('No sign-in URL found in token file');

const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });

await page.goto(signIn, { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForTimeout(2500);
await page.goto('http://localhost:5476/apps/marrow-watcher', { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForTimeout(4000);
// Kiro Crew shows a first-run import wizard over the dashboard. Dismiss it
// before capturing, and confirm it is gone so the shot shows the app page.
for (let attempt = 0; attempt < 12; attempt += 1) {
  const skipImport = page.getByRole('button', { name: 'Skip import', exact: true }).first();
  const skipAll = page.getByText('Skip all', { exact: false }).first();
  if (await skipImport.count()) {
    await skipImport.click().catch(() => undefined);
    await page.waitForTimeout(1200);
    if (await page.getByRole('button', { name: 'Skip import', exact: true }).count()) continue;
    break;
  }
  if (await skipAll.count()) {
    await skipAll.click().catch(() => undefined);
    await page.waitForTimeout(1200);
    if (await page.getByText('IMPORT SETUP', { exact: false }).count()) continue;
    break;
  }
  if (!(await page.getByText('IMPORT SETUP', { exact: false }).count())) break;
  await page.waitForTimeout(1000);
}
console.log('IMPORT WIZARD STILL VISIBLE:', await page.getByText('IMPORT SETUP', { exact: false }).count());
await page.waitForTimeout(22000);

const body = await page.locator('body').innerText().catch(() => '');
const start = body.indexOf('Marrow Watcher');
console.log('APP SECTION >>>');
console.log(body.slice(start, start + 2200));

const heading = page.getByText('Marrow Watcher', { exact: true }).first();
await heading.scrollIntoViewIfNeeded().catch(() => undefined);
await page.waitForTimeout(800);
await page.screenshot({ path: '/root/Marrow/data/crew-app-card.png' });
const box = await heading.boundingBox();
if (box) {
  await page.screenshot({
    path: '/root/Marrow/data/crew-app-panel.png',
    clip: {
      x: Math.max(0, box.x - 20),
      y: Math.max(0, box.y - 20),
      width: Math.min(980, 1440 - Math.max(0, box.x - 20)),
      height: 900,
    },
  });
}
console.log('SCREENSHOTS: data/crew-app-card.png, data/crew-app-panel.png');
await browser.close();
