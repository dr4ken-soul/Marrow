import type { Browser } from 'playwright';

/**
 * Launches the crawler browser.
 *
 * Playwright and the serverless chromium pack are imported dynamically:
 * a module-scope import would force every serverless route that touches
 * @marrow/core to load playwright at startup, which crashes on runtimes
 * where the browser bundle is not traced (and slows cold starts everywhere).
 */
export async function launchBrowser(): Promise<Browser> {
  const isServerless = Boolean(process.env.VERCEL || process.env.VERCEL_ENV || process.env.VERCEL_REGION);
  if (process.env.MARROW_SERVERLESS_BROWSER === '1' || isServerless) {
    const { default: serverlessChromium } = await import('@sparticuz/chromium-min');
    const packUrl = process.env.CHROMIUM_PACK_URL
      ?? 'https://github.com/Sparticuz/chromium/releases/download/v137.0.1/chromium-v137.0.1-pack.x64.tar';
    const executablePath = await serverlessChromium.executablePath(packUrl);
    const { chromium } = await import('playwright');
    return chromium.launch({
      args: [
        ...serverlessChromium.args,
        '--no-sandbox',
        '--disable-dev-shm-usage',
      ],
      executablePath,
      headless: true,
    });
  }
  const { chromium } = await import('playwright');
  return chromium.launch({ headless: true, args: ['--no-sandbox'] });
}
