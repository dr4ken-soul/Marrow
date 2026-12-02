import { createHash } from 'node:crypto';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import type { Page } from 'playwright';
import { classifyDestructive } from './guardrail.ts';
import type { AriaAnchor } from '../types/index.ts';

const PRIVATE_IPV4 = /^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/;

function isPrivateAddress(address: string): boolean {
  const version = isIP(address);
  if (version === 4) {
    const parts = address.split('.').map(Number);
    const [a = 0, b = 0] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (version === 6) {
    const normalized = address.toLowerCase().split('%')[0] ?? '';
    if (normalized === '::1' || normalized === '::') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
    if (normalized.startsWith('fe80')) return true;
    if (normalized.startsWith('::ffff:')) {
      const mapped = normalized.slice('::ffff:'.length);
      return isPrivateAddress(mapped);
    }
    return false;
  }
  return true;
}

export async function assertResolvedAddressIsPublic(url: URL, allowPrivate = false): Promise<void> {
  if (allowPrivate) return;
  if (isIP(url.hostname)) {
    if (isPrivateAddress(url.hostname)) throw new Error(`Blocked private or metadata address: ${url.hostname}`);
    return;
  }
  if (url.hostname === 'localhost') throw new Error('Blocked localhost address');
  try {
    const addresses = await lookup(url.hostname, { all: true });
    const blocked = addresses.find((entry) => isPrivateAddress(entry.address));
    if (blocked) throw new Error(`Blocked private or metadata address: ${blocked.address}`);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Blocked')) throw error;
    throw new Error(`Could not resolve target host: ${url.hostname}`);
  }
}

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

const IMPLICIT_ROLES: Record<string, string> = {
  button: 'button',
  a: 'link',
  select: 'combobox',
  textarea: 'textbox',
  h1: 'heading',
  h2: 'heading',
  h3: 'heading',
  h4: 'heading',
  h5: 'heading',
  h6: 'heading',
};

export function inferRole(tag: string, explicitRole: string | null, inputType: string): string {
  if (explicitRole) return explicitRole;
  if (tag === 'input') {
    if (inputType === 'checkbox') return 'checkbox';
    if (inputType === 'radio') return 'radio';
    if (inputType === 'number') return 'spinbutton';
    if (inputType === 'submit' || inputType === 'button' || inputType === 'reset') return 'button';
    if (inputType === 'search') return 'searchbox';
    return 'textbox';
  }
  return IMPLICIT_ROLES[tag] ?? tag;
}

export function roleLocator(role: string, name: string): string {
  const escaped = name.replace(/"/g, '\\"');
  return `role=${role}[name="${escaped}"]`;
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
        inputType: input.type ?? '',
        name: item.getAttribute('aria-label') ?? (item.textContent ?? '').replace(/\s+/g, ' ').trim() ?? '',
        id: item.getAttribute('data-anchor-id') ?? item.id ?? '',
        disabled: item.hasAttribute('disabled') || item.getAttribute('aria-disabled') === 'true',
        placeholder: item.getAttribute('placeholder') ?? '',
        transitionIntent: item.getAttribute('data-transition') ?? undefined,
        ariaDangerous: item.getAttribute('aria-dangerous') === 'true',
        nextState: item.getAttribute('data-next-state') ?? undefined,
        probeable: item.getAttribute('data-probe') !== 'false',
        type: input.type ?? '',
      };
    }).catch(() => null);
    if (!data) continue;

    const name = data.name || data.placeholder || data.id;
    if (!name) continue;
    const role = inferRole(data.role, null, data.inputType);
    const verdict = classifyDestructive(name, [data.id, data.type, data.ariaDangerous ? 'aria-dangerous' : '']);
    const box = await element.boundingBox().catch(() => null);
    anchors.push({
      id: data.id || `anchor-${index}`,
      role,
      name,
      locator: roleLocator(role, name),
      dataLocator: data.id ? `[data-anchor-id="${data.id}"]` : undefined,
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

export async function captureAriaSnapshot(page: Page): Promise<string | undefined> {
  try {
    return (await page.locator('body').ariaSnapshot()).slice(0, 20000);
  } catch {
    return undefined;
  }
}

export async function captureScreenshot(page: Page): Promise<string | undefined> {
  try {
    const buffer = await page.screenshot({ type: 'jpeg', quality: 35, fullPage: false });
    return `data:image/jpeg;base64,${buffer.toString('base64')}`;
  } catch {
    return undefined;
  }
}
