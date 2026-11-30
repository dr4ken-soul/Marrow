import { chromium, type Browser } from 'playwright';

export async function launchBrowser(): Promise<Browser> {
  if (process.env.VERCEL) {
    const { default: serverlessChromium } = await import('@sparticuz/chromium');
    const executablePath = await serverlessChromium.executablePath();
    return chromium.launch({
      args: [...serverlessChromium.args, '--no-sandbox', '--disable-dev-shm-usage'],
      executablePath,
      headless: true,
    });
  }
  return chromium.launch({ headless: true, args: ['--no-sandbox'] });
}
