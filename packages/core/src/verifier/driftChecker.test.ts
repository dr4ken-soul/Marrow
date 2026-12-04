import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { checkDrift } from './driftChecker.ts';
import { extractDomStateHash } from '../crawler/ariaExtractor.ts';
import type { CompiledRun } from '../types/index.ts';

const FIXTURE = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Drift Fixture</title></head>
<body>
  <h1>Drift Fixture</h1>
  <button type="button" data-anchor-id="register-manifest">Register Manifest</button>
  <button type="button" data-anchor-id="inspect-BRTH1100236">Inspect</button>
</body></html>`;

const WIZARD_FIXTURE = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Drift Fixture</title></head>
<body>
  <h1>Drift Fixture</h1>
  <label>Container ID <input name="containerId" data-anchor-id="input-container-id"></label>
</body></html>`;

async function withFixture(run: (origin: string) => Promise<void>, html = FIXTURE): Promise<void> {
  const server = http.createServer((_request, response) => {
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    response.end(html);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  const previous = process.env.MARROW_SPECIMEN_ORIGIN;
  process.env.MARROW_SPECIMEN_ORIGIN = `http://127.0.0.1:${port}`;
  try {
    await run(process.env.MARROW_SPECIMEN_ORIGIN);
  } finally {
    if (previous === undefined) delete process.env.MARROW_SPECIMEN_ORIGIN;
    else process.env.MARROW_SPECIMEN_ORIGIN = previous;
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

function compiledRun(targetUrl: string, anchorNames: string[]): CompiledRun {
  return {
    id: 'drift-run', targetUrl, targetName: 'Fixture', status: 'ready', synthesisMode: 'deterministic',
    states: [{
      id: 'LedgerView', label: 'Ledger', routeUrl: '/', isInitial: true, isFinal: false,
      ariaAnchors: anchorNames.map((name, index) => ({
        id: `anchor-${index}`, role: 'button', name, locator: `role=button[name="${name}"]`,
        disabled: false, isDestructive: false,
      })),
      earsRequirements: [], domStateHash: 'hash', position: { x: 0, y: 0 },
    }],
    transitions: [], tools: [], scxmlXml: '<scxml />', earsMarkdown: '', mcpServerCode: '',
    kiroPowerManifestJson: '', pbtReport: null, createdAt: new Date().toISOString(),
  };
}

test('drift check compares the live accessibility tree with the compiled anchors', async () => {
  await withFixture(async (origin) => {
    const report = await checkDrift(compiledRun(`${origin}/fixture`, ['Register Manifest', 'Void Manifest']));
    assert.equal(report.checkedAnchors, 2);
    assert.equal(report.drifted, true);
    assert.deepEqual(report.missingAnchors.map((anchor) => anchor.name), ['Void Manifest']);
    assert.match(report.summary, /missing/);
  });
});

test('drift check reports no drift when every compiled anchor is still present', async () => {
  await withFixture(async (origin) => {
    const report = await checkDrift(compiledRun(`${origin}/fixture`, ['Register Manifest', 'Inspect']));
    assert.equal(report.drifted, false);
    assert.deepEqual(report.missingAnchors, []);
  });
});


test('drift is judged against the state the live page is in, not against every state', async () => {
  await withFixture(async (origin) => {
    const browser = await import('playwright');
    const probe = await browser.chromium.launch({ headless: true });
    const page = await probe.newPage();
    await page.goto(`${origin}/fixture`, { waitUntil: 'domcontentloaded' });
    const live = await extractDomStateHash(page);
    await probe.close();

    const base = compiledRun(`${origin}/fixture`, ['Register Manifest', 'Inspect']);
    base.states.push({
      id: 'ManifestWizardStep1', label: 'Wizard', routeUrl: '/', isInitial: false, isFinal: false,
      ariaAnchors: [
        { id: 'wizard-container', role: 'textbox', name: 'Container ID', locator: 'role=textbox[name="Container ID"]', disabled: false, isDestructive: false },
        { id: 'wizard-continue', role: 'button', name: 'Continue', locator: 'role=button[name="Continue"]', disabled: false, isDestructive: false },
      ],
      earsRequirements: [], domStateHash: 'wizard-hash', position: { x: 0, y: 0 },
    });
    base.states[0]!.domStateHash = live.hash;

    const report = await checkDrift(base);
    assert.equal(report.drifted, false, 'anchors of a state that is not open are not drift');
    assert.equal(report.checkedAnchors, 2);
  });
});

test('drift is reported when the live state lost one of its own anchors', async () => {
  await withFixture(async (origin) => {
    const browser = await import('playwright');
    const probe = await browser.chromium.launch({ headless: true });
    const page = await probe.newPage();
    await page.goto(`${origin}/fixture`, { waitUntil: 'domcontentloaded' });
    const live = await extractDomStateHash(page);
    await probe.close();

    const base = compiledRun(`${origin}/fixture`, ['Register Manifest']);
    base.states[0]!.domStateHash = 'other-hash';
    base.states.push({
      id: 'ManifestWizardStep1', label: 'Wizard', routeUrl: '/', isInitial: false, isFinal: false,
      ariaAnchors: [
        { id: 'wizard-container', role: 'textbox', name: 'Container ID', locator: 'role=textbox[name="Container ID"]', disabled: false, isDestructive: false },
        { id: 'wizard-continue', role: 'button', name: 'Continue', locator: 'role=button[name="Continue"]', disabled: false, isDestructive: false },
      ],
      earsRequirements: [], domStateHash: live.hash, position: { x: 0, y: 0 },
    });

    const report = await checkDrift(base);
    assert.equal(report.drifted, true);
    assert.deepEqual(report.missingAnchors.map((anchor) => anchor.name), ['Continue']);
    assert.equal(report.checkedAnchors, 2);
  }, WIZARD_FIXTURE);
});

test('drift check waits for a late-hydrating page before comparing anchors', async () => {
  const late = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Drift Fixture</title></head>
<body><h1>Drift Fixture</h1><script>
  setTimeout(() => {
    const button = document.createElement('button');
    button.setAttribute('data-anchor-id', 'register-manifest');
    button.textContent = 'Register Manifest';
    document.body.appendChild(button);
  }, 1500);
</script></body></html>`;
  await withFixture(async (origin) => {
    const report = await checkDrift(compiledRun(`${origin}/fixture`, ['Register Manifest']));
    assert.equal(report.drifted, false, 'a control that hydrates late is not drift');
    assert.equal(report.checkedAnchors, 1);
  }, late);
});

test('drift check does not report drift while the target is still initializing', async () => {
  const initializing = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Drift Fixture</title></head>
<body><p>INITIALIZING TARGET SESSION</p><button type="button">Open Dev Tools</button><script>
  setTimeout(() => {
    document.body.innerHTML = '<h1>Drift Fixture</h1><button type="button" data-anchor-id="register-manifest">Register Manifest</button>';
  }, 1500);
</script></body></html>`;
  await withFixture(async (origin) => {
    const report = await checkDrift(compiledRun(`${origin}/fixture`, ['Register Manifest']));
    assert.equal(report.drifted, false, 'an initializing page is not drift');
    assert.equal(report.checkedAnchors, 1);
  }, initializing);
});

test('drift check refuses a private target that is not the configured specimen origin', async () => {
  const previous = process.env.MARROW_SPECIMEN_ORIGIN;
  process.env.MARROW_SPECIMEN_ORIGIN = 'http://localhost:3000';
  try {
    await assert.rejects(
      () => checkDrift(compiledRun('http://169.254.169.254/latest/meta-data', ['Register Manifest'])),
      /Blocked|private|metadata/i,
    );
  } finally {
    if (previous === undefined) delete process.env.MARROW_SPECIMEN_ORIGIN;
    else process.env.MARROW_SPECIMEN_ORIGIN = previous;
  }
});
