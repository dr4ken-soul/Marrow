import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import { executeLiveTool } from './liveMcpRunner.ts';
import type { CompiledRun } from '../types/index.ts';

function guardedRun(origin: string): CompiledRun {
  return {
    id: 'runner-hydration-fixture',
    targetUrl: `${origin}/specimen`,
    targetName: 'Fixture',
    status: 'ready',
    synthesisMode: 'deterministic',
    createdAt: new Date().toISOString(),
    states: [{
      id: 'ClearanceInspect',
      domStateHash: 'before',
      label: 'Clearance Inspect',
      routeUrl: `${origin}/specimen`,
      ariaAnchors: [],
      isInitial: true,
      isFinal: false,
      earsRequirements: [],
      position: { x: 0, y: 0 },
    }],
    transitions: [{
      id: 'guard',
      fromStateId: 'ClearanceInspect',
      toStateId: 'ClearanceInspectGuard',
      event: 'void_manifest',
      requiresApproval: true,
      anchorId: 'void-manifest',
      mcpToolName: 'void_manifest',
    }],
    tools: [{
      name: 'void_manifest',
      description: 'Voids an existing manifest',
      inputSchema: { type: 'object', properties: {} },
      fromStateId: 'ClearanceInspect',
      toStateId: 'ClearanceInspectGuard',
      requiresApproval: true,
      anchorId: 'void-manifest',
      locator: 'role=button[name="Void Manifest"]',
      dataLocator: '[data-anchor-id="void-manifest"]',
    }],
    earsMarkdown: '',
    scxmlXml: '',
    mcpServerCode: '',
    kiroPowerManifestJson: '{}',
    pbtReport: {
      passed: true,
      runsExecuted: 100,
      invariantsChecked: [],
      counterexamples: [],
      seed: 1,
      durationMs: 0,
    },
  };
}

test('live runner blocks a redirect to a different private origin before request', async () => {
  let privateTargetHits = 0;
  const privateTarget: Server = createServer((_request, response) => {
    privateTargetHits += 1;
    response.writeHead(200, { 'content-type': 'text/html' });
    response.end('<!doctype html><html><body>No guarded control here</body></html>');
  });
  await new Promise<void>((resolve) => privateTarget.listen(0, '127.0.0.1', resolve));
  const privateAddress = privateTarget.address();
  if (!privateAddress || typeof privateAddress === 'string') throw new Error('Private fixture did not bind');
  const privateOrigin = `http://127.0.0.1:${privateAddress.port}`;
  const redirector: Server = createServer((_request, response) => {
    response.writeHead(302, { location: `${privateOrigin}/metadata` });
    response.end();
  });
  await new Promise<void>((resolve) => redirector.listen(0, '127.0.0.1', resolve));
  const redirectAddress = redirector.address();
  if (!redirectAddress || typeof redirectAddress === 'string') throw new Error('Redirect fixture did not bind');
  const redirectOrigin = `http://127.0.0.1:${redirectAddress.port}`;
  const previousOrigin = process.env.MARROW_SPECIMEN_ORIGIN;
  process.env.MARROW_SPECIMEN_ORIGIN = redirectOrigin;
  try {
    await assert.rejects(() => executeLiveTool({
      run: guardedRun(redirectOrigin),
      toolName: 'void_manifest',
      args: {},
      approvalToken: 'VOID',
    }));
    assert.equal(privateTargetHits, 0, 'the runner must not transmit the private redirect request');
  } finally {
    if (previousOrigin === undefined) delete process.env.MARROW_SPECIMEN_ORIGIN;
    else process.env.MARROW_SPECIMEN_ORIGIN = previousOrigin;
    await Promise.all([
      new Promise<void>((resolve, reject) => redirector.close((error) => error ? reject(error) : resolve())),
      new Promise<void>((resolve, reject) => privateTarget.close((error) => error ? reject(error) : resolve())),
    ]);
  }
});

test('live runner waits for hydration and reports the observed guarded destination', async () => {
  const html = `<!doctype html><html><head><title>Runner fixture</title></head>
    <body data-berth-state="ClearanceInspect">
      <button type="button" data-anchor-id="void-manifest">Stale decoy</button>
      <button type="button" data-role-target data-anchor-id="void-manifest">Void Manifest</button>
      <script async src="/hydrate.js"></script>
    </body></html>`;
  const script = `
    document.querySelector('[data-role-target]').addEventListener('click', () => {
      document.body.dataset.berthState = 'VoidManifestConfirm';
    });
  `;
  const server: Server = createServer((request, response) => {
    if (request.url === '/hydrate.js') {
      setTimeout(() => {
        response.writeHead(200, { 'content-type': 'text/javascript' });
        response.end(script);
      }, 2500);
      return;
    }
    response.writeHead(200, { 'content-type': 'text/html' });
    response.end(html);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Fixture server did not bind');
  const origin = `http://127.0.0.1:${address.port}`;
  const previousOrigin = process.env.MARROW_SPECIMEN_ORIGIN;
  process.env.MARROW_SPECIMEN_ORIGIN = origin;
  try {
    const result = await executeLiveTool({
      run: guardedRun(origin),
      toolName: 'void_manifest',
      args: {},
      approvalToken: 'VOID',
    });
    assert.equal(result.activeStateId, 'VoidManifestConfirm');
    const content = result.jsonRpcResponse.result as { content: Array<{ text: string }> };
    const payload = JSON.parse(content.content[0]?.text ?? '{}') as { observedState?: string };
    assert.equal(payload.observedState, 'VoidManifestConfirm');
  } finally {
    if (previousOrigin === undefined) delete process.env.MARROW_SPECIMEN_ORIGIN;
    else process.env.MARROW_SPECIMEN_ORIGIN = previousOrigin;
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
