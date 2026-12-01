import { createHash } from 'node:crypto';
import type { Page } from 'playwright';
import { classifyDestructive } from './guardrail.ts';
import type { AriaAnchor } from '../types/index.ts';

const PRIVATE_IPV4 = /^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/;

export function validateTargetUrl(input: string): URL {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new Error('Invalid target URL');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`Unsupported protocol: ${url.protocol}`);
  }
  const specimenOrigin = process.env.MARROW_SPECIMEN_ORIGIN ?? 'http://localhost:3000';
  const blockedHost =
    PRIVATE_IPV4.test(url.hostname)
    || url.hostname === '0.0.0.0'
    || url.hostname === '::1'
    || url.hostname === '[::1]'
    || url.hostname.startsWith('fc')
    || url.hostname.startsWith('fd');
  if (url.origin !== specimenOrigin && blockedHost) {
    throw new Error(`Blocked private or metadata address: ${url.hostname}`);
  }
  if ((url.hostname === 'localhost' || url.hostname.endsWith('.localhost')) && url.origin !== specimenOrigin) {
    throw new Error('Blocked localhost address');
  }
  if (url.username || url.password) {
    throw new Error('Credentials in target URL are not allowed');
  }
  return url;
}

function accessibleName(element: {
  getAttribute(name: string): string | null;
  textContent: string | null;
  id?: string;
}): string {
  const aria = element.getAttribute('aria-label');
  if (aria) return aria.trim();
  const labelledBy = element.getAttribute('aria-labelledby');
  if (labelledBy) return labelledBy.trim();
  return (element.textContent ?? '').replace(/\s+/g, ' ').trim() || element.id || 'unnamed';
}

export async function extractAriaAnchors(page: Page): Promise<AriaAnchor[]> {
  const elements = page.locator('button, a[href], input, select, textarea, [role="button"]');
  const count = await elements.count();
  const anchors: AriaAnchor[] = [];

  for (let index = 0; index < count && anchors.length < 120; index += 1) {
    const element = elements.nth(index);
    const data = await element.evaluate((node) => {
      const item = node as HTMLElement;
      const input = item as HTMLInputElement;
      return {
        role: item.getAttribute('role') ?? item.tagName.toLowerCase(),
        name: item.getAttribute('aria-label') ?? (item.textContent ?? '').replace(/\s+/g, ' ').trim() ?? '',
        id: item.getAttribute('data-anchor-id') ?? item.id ?? '',
        disabled: item.hasAttribute('disabled') || item.getAttribute('aria-disabled') === 'true',
        placeholder: item.getAttribute('placeholder') ?? '',
        transitionIntent: item.getAttribute('data-transition') ?? undefined,
        nextState: item.getAttribute('data-next-state') ?? undefined,
        probeable: item.getAttribute('data-probe') !== 'false',
        type: input.type ?? '',
      };
    }).catch(() => null);
    if (!data) continue;

    const name = data.name || data.placeholder || data.id;
    if (!name) continue;
    const verdict = classifyDestructive(name, [data.id, data.type]);
    const box = await element.boundingBox().catch(() => null);
    anchors.push({
      id: data.id || `anchor-${index}`,
      role: data.role,
      name,
      locator: data.id ? `[data-anchor-id="${data.id}"]` : `text=${name.slice(0, 60)}`,
      disabled: data.disabled,
      isDestructive: verdict.isDestructive,
      guardReason: verdict.guardReason,
      transitionIntent: data.transitionIntent,
      nextState: data.nextState,
      probeable: data.probeable,
      boundingBox: box ? { x: box.x, y: box.y, width: box.width, height: box.height } : undefined,
    });
  }
  return anchors;
}

export async function extractDomStateHash(page: Page): Promise<{ hash: string; marker: string }> {
  const snapshot = await page.evaluate(() => {
    const root = document.querySelector('[data-berth-state]') as HTMLElement | null;
    const marker = root?.getAttribute('data-berth-state') ?? document.title ?? '';
    const anchors = Array.from(document.querySelectorAll('[data-anchor-id]'))
      .map((element) => element.getAttribute('data-anchor-id') ?? '')
      .join(',');
    const headings = Array.from(document.querySelectorAll('h1, h2, [role="dialog"] h2'))
      .map((element) => (element.textContent ?? '').replace(/\s+/g, ' ').trim())
      .join('|');
    return { marker, anchors, headings, url: location.pathname + location.search };
  });
  const hash = createHash('sha256')
    .update(`${snapshot.url}|${snapshot.marker}|${snapshot.anchors}|${snapshot.headings}`)
    .digest('hex')
    .slice(0, 16);
  return { hash, marker: snapshot.marker };
}

export async function captureScreenshot(page: Page): Promise<string | undefined> {
  try {
    const buffer = await page.screenshot({ type: 'jpeg', quality: 35, fullPage: false });
    return `data:image/jpeg;base64,${buffer.toString('base64')}`;
  } catch {
    return undefined;
  }
}
