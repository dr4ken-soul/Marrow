import { chromium, type Browser } from 'playwright';

export async function launchBrowser(): Promise<Browser> {
  const isServerless = Boolean(process.env.VERCEL || process.env.VERCEL_ENV || process.env.VERCEL_REGION);
  if (process.env.MARROW_SERVERLESS_BROWSER === '1' || isServerless) {
    const { default: serverlessChromium } = await import('@sparticuz/chromium-min');
    const packUrl = process.env.CHROMIUM_PACK_URL
      ?? 'https://github.com/Sparticuz/chromium/releases/download/v137.0.1/chromium-v137.0.1-pack.x64.tar';
    const executablePath = await serverlessChromium.executablePath(packUrl);
    return chromium.launch({
      args: [
        ...serverlessChromium.args.filter((arg) => arg !== '--single-process' && arg !== '--no-zygote'),
        '--no-sandbox',
        '--disable-dev-shm-usage',
      ],
      executablePath,
      headless: true,
    });
  }
  return chromium.launch({ headless: true, args: ['--no-sandbox'] });
}
