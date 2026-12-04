import { execFileSync } from 'node:child_process';
import { chromium } from '/root/Marrow/node_modules/playwright/index.mjs';
const base = execFileSync('/root/KiroCrew/.venv/bin/kirocrew', ['token', '--port', '5476'], { encoding: 'utf8' }).trim().split('\n').pop();
const u = new URL(base);
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
for (const route of ['/apps/marrow-watcher', '/app/marrow-watcher', '/panels/marrow-watcher', '/ui/marrow-watcher', '/apps/marrow-watcher/panel', '/dashboard/apps']) {
  await page.goto(u.origin + route + u.search, { waitUntil: 'domcontentloaded', timeout: 40000 }).catch(() => {});
  await page.waitForTimeout(4500);
  const text = await page.evaluate(() => document.body.innerText).catch(() => '');
  const hit = /Drift|Marrow Watcher|Watched target|Guarded/i.test(text);
  console.log(route, '-> panel-like content:', hit, '| chars:', text.length);
  if (hit) { await page.screenshot({ path: `/root/Marrow/demo-video/analysis/kc-route-${route.replace(/[\\/]/g, '_')}.png` }); console.log('  saved screenshot'); }
}
await browser.close();
