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
await page.waitForTimeout(28000);

const body = await page.locator('body').innerText().catch(() => '');
const start = body.indexOf('Marrow Watcher');
console.log('APP SECTION >>>');
console.log(body.slice(start, start + 2200));

await page.screenshot({ path: '/root/Marrow/data/crew-dashboard-full.png', fullPage: true });
const heading = page.getByText('Marrow Watcher', { exact: true }).first();
const card = heading.locator('xpath=ancestor::*[contains(@class,"rounded") or @role="region" or self::div][1]').first();
if (await card.count()) {
  await card.screenshot({ path: '/root/Marrow/data/crew-app-card.png' }).catch(() => undefined);
}
await page.locator('text=Marrow Watcher').first().scrollIntoViewIfNeeded().catch(() => undefined);
await page.screenshot({ path: '/root/Marrow/data/crew-app-card.png', clip: await page.locator('text=Marrow Watcher').first().boundingBox().then((box) => box ? { x: Math.max(0, box.x - 24), y: Math.max(0, box.y - 24), width: 900, height: 820 } : undefined).catch(() => undefined) }).catch(() => undefined);
console.log('SCREENSHOTS: data/crew-dashboard-full.png, data/crew-app-card.png');
await browser.close();
