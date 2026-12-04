import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { chromium } from 'playwright';
import type { Browser, Page } from 'playwright';
import { extractAriaAnchors } from './ariaExtractor.ts';

const FIXTURE = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Fixture Ledger</title></head>
<body>
  <h1>Fixture Ledger</h1>
  <button type="button" id="reg" data-anchor-id="register-manifest">Register Manifest</button>
  <table>
    <thead><tr><th>Container</th><th>Action</th></tr></thead>
    <tbody>
      <tr><td>BRTH1100236</td><td><button type="button" class="inspect" data-anchor-id="inspect-BRTH1100236">Inspect</button></td></tr>
      <tr><td>GLNX7014458</td><td><button type="button" class="inspect" data-anchor-id="inspect-GLNX7014458">Inspect</button></td></tr>
    </tbody>
  </table>
  <input type="search" placeholder="Search container manifests" data-anchor-id="search" aria-label="Search container manifests" />
  <label>Container ID <input name="containerId" required pattern="[A-Z]{4}[0-9]{7}" data-anchor-id="input-container-id" /></label>
  <label>Weight <input name="weightTons" type="number" required min="0.1" max="100" step="0.1" data-anchor-id="input-weight" /></label>
  <select name="status" required data-anchor-id="input-status"><option>Hold</option><option>Cleared</option></select>
  <input name="confirmed" type="checkbox" data-anchor-id="input-confirmed" aria-label="Confirmed" />
  <button type="button" id="amp" data-anchor-id="amp">Ampersand &amp; Co</button>
  <button type="button" id="void" data-anchor-id="void">Void Manifest</button>
</body>
</html>`;

async function withFixturePage(run: (page: Page) => Promise<void>): Promise<void> {
  const server = http.createServer((_request, response) => {
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    response.end(FIXTURE);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  let browser: Browser | undefined;
  try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${port}/fixture`, { waitUntil: 'domcontentloaded' });
    await run(page);
  } finally {
    await browser?.close();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

test('extracts anchors from the accessibility tree with role based locators', async () => {
  await withFixturePage(async (page) => {
    const anchors = await extractAriaAnchors(page);

    assert.ok(anchors.length >= 6, `expected at least 6 anchors, got ${anchors.length}`);

    for (const anchor of anchors) {
      assert.match(
        anchor.locator,
        /^role=/,
        `anchor ${anchor.id} must use a role locator, got ${anchor.locator}`,
      );
    }
  });
});

test('every emitted locator resolves to exactly one element', async () => {
  await withFixturePage(async (page) => {
    const anchors = await extractAriaAnchors(page);
    for (const anchor of anchors) {
      const count = await page.locator(anchor.locator).count();
      assert.equal(count, 1, `locator ${anchor.locator} matched ${count} elements`);
    }
  });
});

test('reads role and accessible name from the accessibility tree', async () => {
  await withFixturePage(async (page) => {
    const anchors = await extractAriaAnchors(page);
    const register = anchors.find((anchor) => anchor.id === 'register-manifest');
    assert.ok(register, 'register-manifest anchor missing');
    assert.equal(register.role, 'button');
    assert.equal(register.name, 'Register Manifest');
    assert.equal(register.locator, 'role=button[name="Register Manifest"]');

    const search = anchors.find((anchor) => anchor.id === 'search');
    assert.ok(search, 'search anchor missing');
    assert.equal(search.role, 'searchbox');
    assert.equal(search.name, 'Search container manifests');
  });
});

test('does not html escape the accessible name', async () => {
  await withFixturePage(async (page) => {
    const anchors = await extractAriaAnchors(page);
    const amp = anchors.find((anchor) => anchor.id === 'amp');
    assert.ok(amp, 'amp anchor missing');
    assert.equal(amp.name, 'Ampersand & Co');
    assert.equal(amp.locator, 'role=button[name="Ampersand & Co"]');
    assert.equal(await page.locator(amp.locator).count(), 1);
  });
});

test('disambiguates repeated accessible names with an ancestor scope', async () => {
  await withFixturePage(async (page) => {
    const anchors = await extractAriaAnchors(page);
    const inspect = anchors.filter((anchor) => anchor.name === 'Inspect');
    assert.equal(inspect.length, 2, 'expected two Inspect anchors');
    assert.notEqual(inspect[0]!.locator, inspect[1]!.locator, 'both Inspect buttons share a locator');
    for (const anchor of inspect) {
      assert.match(anchor.locator, /^role=row\[name\*=/, `expected a row scope, got ${anchor.locator}`);
      assert.equal(await page.locator(anchor.locator).count(), 1);
    }
  });
});

test('derives form argument names, schemas and constraints from real controls', async () => {
  await withFixturePage(async (page) => {
    const anchors = await extractAriaAnchors(page);
    const container = anchors.find((anchor) => anchor.id === 'input-container-id');
    assert.deepEqual(container?.formField, {
      name: 'containerId',
      required: true,
      schema: { type: 'string', pattern: '[A-Z]{4}[0-9]{7}' },
    });
    const weight = anchors.find((anchor) => anchor.id === 'input-weight');
    assert.deepEqual(weight?.formField, {
      name: 'weightTons',
      required: true,
      schema: { type: 'number', minimum: 0.1, maximum: 100 },
    });
    const status = anchors.find((anchor) => anchor.id === 'input-status');
    assert.deepEqual(status?.formField, {
      name: 'status',
      required: true,
      schema: { type: 'string', enum: ['Hold', 'Cleared'] },
    });
    const confirmed = anchors.find((anchor) => anchor.id === 'input-confirmed');
    assert.deepEqual(confirmed?.formField, {
      name: 'confirmed', required: false, schema: { type: 'boolean' },
    });
  });
});

test('marks destructive controls with a guard reason', async () => {
  await withFixturePage(async (page) => {
    const anchors = await extractAriaAnchors(page);
    const voidAnchor = anchors.find((anchor) => anchor.id === 'void');
    assert.ok(voidAnchor, 'void anchor missing');
    assert.equal(voidAnchor.isDestructive, true);
    assert.match(voidAnchor.guardReason ?? '', /Destructive intent/);
  });
});
