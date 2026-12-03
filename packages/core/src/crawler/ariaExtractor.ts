import { createHash, randomUUID } from 'node:crypto';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import type { Locator, Page } from 'playwright';
import { classifyDestructive } from './guardrail.ts';
import { escapeLocatorName, selectDisambiguationToken } from './roleLocator.ts';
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
  return `role=${role}[name="${escapeLocatorName(name)}"]`;
}

/**
 * Parses the first line of a Playwright ARIA snapshot.
 *
 * `locator.ariaSnapshot()` renders the accessibility tree for the subtree
 * rooted at that element, so the first line describes the element itself:
 *
 *   - button "Register Manifest"
 *   - row "BRTH1100236 Aster Mariner 31.2 Hold BL-2026-00421 Inspect"
 *   - textbox "Search container manifests"
 *
 * The name is computed by Playwright's own accessible-name algorithm, which is
 * exactly what the `role=` selector engine matches against, so a name read
 * here will resolve through `getByRole`.
 */
export function parseAriaSnapshotIdentity(snapshot: string): { role: string; name: string } | null {
  const firstLine = (snapshot.split('\n')[0] ?? '').trim();
  const match = /^-\s+([a-zA-Z][\w-]*)(?:\s+"((?:[^"\\]|\\.)*)")?/.exec(firstLine);
  if (!match) return null;
  const role = match[1]!;
  const name = (match[2] ?? '').replace(/\\(["\\])/g, '$1');
  return { role, name };
}

/** Roles that can act as an ancestor scope for disambiguation. */
const SCOPE_ROLES = new Set([
  'row',
  'cell',
  'columnheader',
  'rowheader',
  'listitem',
  'gridcell',
  'region',
  'group',
  'article',
  'form',
  'table',
  'navigation',
  'dialog',
  'tablist',
  'tabpanel',
  'menu',
  'menubar',
  'listbox',
  'tree',
  'treeitem',
  'main',
  'banner',
  'complementary',
]);

interface ElementMeta {
  role: string;
  inputType: string;
  domName: string;
  id: string;
  disabled: boolean;
  placeholder: string;
  transitionIntent?: string;
  ariaDangerous: boolean;
  nextState?: string;
  probeable: boolean;
  type: string;
}

async function readElementMeta(element: Locator): Promise<ElementMeta | null> {
  return element
    .evaluate((node) => {
      const item = node as HTMLElement;
      const input = item as HTMLInputElement;
      return {
        role: item.getAttribute('role') ?? item.tagName.toLowerCase(),
        inputType: input.type ?? '',
        domName: item.getAttribute('aria-label') ?? (item.textContent ?? '').replace(/\s+/g, ' ').trim() ?? '',
        id: item.getAttribute('data-anchor-id') ?? item.id ?? '',
        disabled: item.hasAttribute('disabled') || item.getAttribute('aria-disabled') === 'true',
        placeholder: item.getAttribute('placeholder') ?? '',
        transitionIntent: item.getAttribute('data-transition') ?? undefined,
        ariaDangerous: item.getAttribute('aria-dangerous') === 'true',
        nextState: item.getAttribute('data-next-state') ?? undefined,
        probeable: item.getAttribute('data-probe') !== 'false',
        type: input.type ?? '',
      };
    })
    .catch(() => null);
}

/** Reads role and accessible name straight from the accessibility tree. */
async function accessibleIdentity(element: Locator): Promise<{ role: string; name: string } | null> {
  try {
    const snapshot = await element.ariaSnapshot({ timeout: 3000 });
    const parsed = parseAriaSnapshotIdentity(snapshot);
    if (parsed && parsed.role && parsed.role !== 'generic') return parsed;
  } catch {
    // Fall back to the DOM-derived name.
  }
  return null;
}

interface ScopeCandidate {
  role: string;
  name: string;
}

/**
 * Walks the ancestor chain of an element and returns the role and accessible
 * name of each ancestor, closest first.
 *
 * Playwright exposes the ancestors of an element through the `..` selector,
 * and each ancestor's own ARIA snapshot carries the accessible name that the
 * role engine would match against.
 */
export async function ancestorScopes(element: Locator, maxLevels = 4): Promise<ScopeCandidate[]> {
  const scopes: ScopeCandidate[] = [];
  let current = element;
  for (let level = 0; level < maxLevels; level += 1) {
    current = current.locator('..');
    let snapshot: string;
    try {
      snapshot = await current.ariaSnapshot({ timeout: 3000 });
    } catch {
      break;
    }
    const parsed = parseAriaSnapshotIdentity(snapshot);
    if (!parsed || !parsed.role || parsed.role === 'generic') {
      scopes.push({ role: '', name: '' });
      continue;
    }
    scopes.push({ role: parsed.role, name: parsed.name });
  }
  return scopes;
}

/**
 * Resolves a locator that is guaranteed to match exactly one element.
 *
 * Preference order, matching the blueprint's `getByRole(role, { name })`
 * requirement:
 *   1. `role=<role>[name="<name>"]` when the accessible name is unique.
 *   2. `role=<ancestor>[name*="<token>"] >> role=<role>[name="<name>"]` when
 *      an ancestor scope identifies the element uniquely.
 *   3. `role=<role>[name="<name>"] >> nth=<index>` as a positional fallback.
 *   4. The `[data-anchor-id]` selector as a last resort.
 */
async function resolveLocator(
  page: Page,
  element: Locator,
  role: string,
  name: string,
  dataLocator?: string,
): Promise<string> {
  const exact = `role=${role}[name="${escapeLocatorName(name)}"]`;

  const exactCount = await page.locator(exact).count().catch(() => 0);
  if (exactCount === 1) return exact;

  // Try ancestor scopes, closest ancestor first.
  const scopes = await ancestorScopes(element);
  for (const scope of scopes) {
    if (!scope.role || !scope.name || !SCOPE_ROLES.has(scope.role)) continue;
    for (const token of scope.name.split(/\s+/).filter(Boolean)) {
      const candidate = `role=${scope.role}[name*="${escapeLocatorName(token)}"] >> ${exact}`;
      const count = await page.locator(candidate).count().catch(() => 0);
      if (count === 1) return candidate;
    }
  }

  // Positional fallback: find where this element sits among the role matches.
  const index = await indexWithinRoleMatches(page, element, exact);
  if (index >= 0) {
    const positional = `${exact} >> nth=${index}`;
    const count = await page.locator(positional).count().catch(() => 0);
    if (count === 1) return positional;
  }

  if (dataLocator) {
    const dataCount = await page.locator(dataLocator).count().catch(() => 0);
    if (dataCount === 1) return dataLocator;
  }

  return exact;
}

/**
 * Index of `element` inside the set of elements matched by the role locator.
 *
 * Returns -1 when the element cannot be located in that set.
 */
async function indexWithinRoleMatches(page: Page, element: Locator, locator: string): Promise<number> {
  const marker = `marrow-probe-${randomUUID()}`;
  const tagged = await element
    .evaluate((node, tag) => {
      node.setAttribute('data-marrow-probe', tag);
      return true;
    }, marker)
    .catch(() => false);
  if (!tagged) return -1;
  try {
    const matches = await page.locator(locator).all();
    for (let index = 0; index < matches.length; index += 1) {
      const hit = await matches[index]!
        .evaluate((node, tag) => node.getAttribute('data-marrow-probe') === tag, marker)
        .catch(() => false);
      if (hit) return index;
    }
    return -1;
  } catch {
    return -1;
  } finally {
    await element
      .evaluate((node) => node.removeAttribute('data-marrow-probe'))
      .catch(() => undefined);
  }
}

/**
 * Extracts the interactive anchors of the page from the accessibility tree.
 *
 * Every anchor carries a deterministic role + accessible-name locator as
 * required by blueprint section 4.1, and keeps the `[data-anchor-id]`
 * selector as a fallback for elements whose accessible name cannot be
 * resolved uniquely.
 */
export async function extractAriaAnchors(page: Page): Promise<AriaAnchor[]> {
  const elements = page.locator(
    'button, a[href], input, select, textarea, [role="button"], [role="tab"], [role="menuitem"], [role="link"]',
  );
  const count = await elements.count();
  const anchors: AriaAnchor[] = [];

  type Pending = {
    element: Locator;
    role: string;
    name: string;
    meta: ElementMeta;
    domIndex: number;
  };

  const pending: Pending[] = [];

  for (let index = 0; index < count && pending.length < 120; index += 1) {
    const element = elements.nth(index);
    const meta = await readElementMeta(element);
    if (!meta) continue;

    const identity = await accessibleIdentity(element);
    const role = identity?.role ?? inferRole(meta.role, null, meta.inputType);
    const name = identity?.name || meta.domName || meta.placeholder || meta.id;
    if (!name) continue;

    pending.push({ element, role, name, meta, domIndex: index });
  }

  // Resolve every locator independently: the resolver verifies the count of
  // the candidate against the live DOM, so ambiguity is handled per element.
  for (const item of pending) {
    const dataLocator = item.meta.id ? `[data-anchor-id="${item.meta.id}"]` : undefined;
    const locator = await resolveLocator(page, item.element, item.role, item.name, dataLocator);

    const verdict = classifyDestructive(item.name, [
      item.meta.id,
      item.meta.type,
      item.meta.ariaDangerous ? 'aria-dangerous' : '',
    ]);
    const box = await item.element.boundingBox().catch(() => null);
    anchors.push({
      id: item.meta.id || `anchor-${item.domIndex}`,
      role: item.role,
      name: item.name,
      locator,
      dataLocator,
      disabled: item.meta.disabled,
      isDestructive: verdict.isDestructive,
      guardReason: verdict.guardReason,
      transitionIntent: item.meta.transitionIntent,
      nextState: item.meta.nextState,
      probeable: item.meta.probeable,
      boundingBox: box ? { x: box.x, y: box.y, width: box.width, height: box.height } : undefined,
    });
  }

  await page
    .evaluate(() => {
      document.querySelectorAll('[data-marrow-probe]').forEach((node) => {
        node.removeAttribute('data-marrow-probe');
      });
    })
    .catch(() => undefined);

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

/** Full accessibility tree of the page, as required by blueprint section 4.1. */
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
