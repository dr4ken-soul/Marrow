import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { checkDrift } from './driftChecker.ts';
import type { CompiledRun } from '../types/index.ts';

const FIXTURE = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Drift Fixture</title></head>
<body>
  <h1>Drift Fixture</h1>
  <button type="button" data-anchor-id="register-manifest">Register Manifest</button>
  <button type="button" data-anchor-id="inspect-BRTH1100236">Inspect</button>
</body></html>`;

async function withFixture(run: (origin: string) => Promise<void>): Promise<void> {
  const server = http.createServer((_request, response) => {
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    response.end(FIXTURE);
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
