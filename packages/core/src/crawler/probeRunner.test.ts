import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import { crawlTarget } from './probeRunner.ts';

async function withDelayedHydrationFixture(
  run: (origin: string) => Promise<void>,
): Promise<void> {
  const html = `<!doctype html>
    <html><head><title>Hydration fixture</title></head>
    <body data-berth-state="LedgerView">
      <main>
        <h1>Freight ledger</h1>
        <button type="button" data-anchor-id="register-manifest"
          data-transition="open-register" data-next-state="ManifestWizardStep1">Register Manifest</button>
      </main>
      <script async src="/hydrate.js"></script>
    </body></html>`;
  const script = `
    document.querySelector('[data-anchor-id="register-manifest"]').addEventListener('click', () => {
      document.body.dataset.berthState = 'ManifestWizardStep1';
      document.querySelector('h1').textContent = 'Register Manifest Step 1';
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
    await run(origin);
  } finally {
    if (previousOrigin === undefined) delete process.env.MARROW_SPECIMEN_ORIGIN;
    else process.env.MARROW_SPECIMEN_ORIGIN = previousOrigin;
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test('crawler waits for delayed hydration before probing a transition', async () => {
  await withDelayedHydrationFixture(async (origin) => {
    const result = await crawlTarget(`${origin}/specimen`, { maxDepth: 1, maxStates: 4 });
    assert.ok(
      result.states.some((state) => state.id === 'ManifestWizardStep1'),
      `expected the hydrated destination state, got ${result.states.map((state) => state.id).join(', ')}`,
    );
    assert.ok(
      result.edges.some((edge) => edge.fromStateId === 'LedgerView' && edge.toStateId === 'ManifestWizardStep1'),
      'expected a real LedgerView to ManifestWizardStep1 edge',
    );
  });
});

test('crawler replays a role locator when the target has no data anchor id', async () => {
  const html = `<!doctype html><html><head><title>Role replay fixture</title></head>
    <body data-berth-state="LedgerView"><main><h1>Ledger</h1>
      <button type="button" data-transition="open-register" data-next-state="ManifestWizardStep1">Register Manifest</button>
      <script>
        document.querySelector('button').addEventListener('click', () => {
          document.body.dataset.berthState = 'ManifestWizardStep1';
          document.querySelector('h1').textContent = 'Manifest wizard';
        });
      </script>
    </main></body></html>`;
  const server = createServer((_request, response) => {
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
    const result = await crawlTarget(`${origin}/specimen`, { maxDepth: 1, maxStates: 4 });
    assert.ok(result.states.some((state) => state.id === 'ManifestWizardStep1'),
      `role-only destination was not crawled: ${result.states.map((state) => state.id).join(', ')}`);
    const initial = result.states.find((state) => state.id === 'LedgerView');
    assert.equal(initial?.ariaAnchors[0]?.locator, 'role=button[name="Register Manifest"]');
  } finally {
    if (previousOrigin === undefined) delete process.env.MARROW_SPECIMEN_ORIGIN;
    else process.env.MARROW_SPECIMEN_ORIGIN = previousOrigin;
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

import { createBerthSession, getBerthState, resetBerthState } from '../db/sqliteStore.ts';

test('crawler resets mutated Berth session state between replay probes so multi-step submit succeeds', async () => {
  let manifests = ['BRTH1100236'];
  let activeState = 'LedgerView';
  const html = () => `<!doctype html><html><head><title>Stateful wizard</title></head>
    <body data-berth-state="${activeState}">
      <main>
        <h1>Ledger</h1>
        ${manifests.map((id) => `<button type="button" data-anchor-id="inspect-${id}">${id}</button>`).join('')}
        <button type="button" data-anchor-id="register-manifest" data-transition="open-register" data-next-state="ManifestWizardStep1">Register Manifest</button>
        ${activeState === 'ManifestWizardStep1' ? `
          <label>Container ID <input name="containerId" required pattern="[A-Z]{4}[0-9]{7}" minLength="11" maxLength="11" data-anchor-id="input-container-id" /></label>
          <button type="button" data-anchor-id="wizard-continue" data-transition="wizard-continue" data-next-state="ManifestWizardStep2">Continue</button>
        ` : ''}
        ${activeState === 'ManifestWizardStep2' ? `
          <button type="button" data-anchor-id="submit-manifest" data-transition="submit-manifest" data-next-state="LedgerView">Submit Manifest</button>
        ` : ''}
      </main>
      <script>
        document.addEventListener('click', async (event) => {
          const target = event.target.closest('button');
          if (!target) return;
          const id = target.getAttribute('data-anchor-id');
          if (id === 'register-manifest') {
            await fetch('/action?step=open');
            location.reload();
          } else if (id === 'wizard-continue') {
            const val = document.querySelector('[name="containerId"]').value;
            const res = await fetch('/action?step=continue&containerId=' + encodeURIComponent(val));
            if (res.ok) location.reload();
          } else if (id === 'submit-manifest') {
            await fetch('/action?step=submit');
            location.reload();
          }
        });
      </script>
    </body></html>`;

  // Simulate session-backed storage via an external map keyed by berth_session,
  // plus sqliteStore state verification so resetBerthState vs resetBerthSessionState is exercised.
  const server = createServer(async (request, response) => {
    const reqUrl = new URL(request.url ?? '/', 'http://127.0.0.1');
    const cookie = request.headers.cookie ?? '';
    const match = /berth_session=([^;]+)/.exec(cookie);
    const sid = match?.[1] ?? 'default';
    const state = await getBerthState(sid);
    if (reqUrl.pathname === '/action') {
      const step = reqUrl.searchParams.get('step');
      if (step === 'open') {
        activeState = 'ManifestWizardStep1';
      } else if (step === 'continue') {
        const cid = reqUrl.searchParams.get('containerId') ?? '';
        if (state.manifests.some((m) => m.containerId === cid)) {
          response.writeHead(400);
          response.end('duplicate');
          return;
        }
        state.draft = { containerId: cid, vessel: 'V', weightTons: 1 };
        activeState = 'ManifestWizardStep2';
      } else if (step === 'submit') {
        if (state.draft) {
          state.manifests.push({
            containerId: state.draft.containerId,
            vessel: state.draft.vessel,
            status: 'Pending',
            weightTons: state.draft.weightTons,
            billOfLading: 'BL-NEW',
            inspectionFlags: [],
          });
          manifests.push(state.draft.containerId);
          state.draft = undefined;
        }
        activeState = 'LedgerView';
      }
      await import('../db/sqliteStore.ts').then((m) => m.updateBerthState({ ...state, activeStateId: activeState }));
      response.writeHead(200);
      response.end('ok');
      return;
    }
    manifests = state.manifests.map((m) => m.containerId);
    activeState = state.activeStateId;
    response.writeHead(200, { 'content-type': 'text/html' });
    response.end(html());
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Fixture did not bind');
  const origin = `http://127.0.0.1:${address.port}`;
  const previousOrigin = process.env.MARROW_SPECIMEN_ORIGIN;
  process.env.MARROW_SPECIMEN_ORIGIN = origin;
  try {
    const result = await crawlTarget(`${origin}/specimen`, { maxDepth: 3, maxStates: 8 });
    assert.ok(result.states.some((s) => s.id === 'ManifestWizardStep2'));
    assert.ok(result.edges.some((e) => e.fromStateId === 'ManifestWizardStep2' && e.toStateId === 'LedgerView' && e.anchorId === 'submit-manifest'));
  } finally {
    if (previousOrigin === undefined) delete process.env.MARROW_SPECIMEN_ORIGIN;
    else process.env.MARROW_SPECIMEN_ORIGIN = previousOrigin;
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

test('crawler blocks a redirect from the allowed origin to a different private origin', async () => {
  let privateTargetHits = 0;
  const privateTarget = createServer((_request, response) => {
    privateTargetHits += 1;
    response.writeHead(200, { 'content-type': 'text/html' });
    response.end('<!doctype html><html><body><h1>Private target reached</h1></body></html>');
  });
  await new Promise<void>((resolve) => privateTarget.listen(0, '127.0.0.1', resolve));
  const privateAddress = privateTarget.address();
  if (!privateAddress || typeof privateAddress === 'string') throw new Error('Private fixture did not bind');
  const privateOrigin = `http://127.0.0.1:${privateAddress.port}`;

  const redirector = createServer((_request, response) => {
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
    await assert.rejects(
      () => crawlTarget(`${redirectOrigin}/specimen`, { maxDepth: 0 }),
      /private|metadata|blocked/i,
    );
    assert.equal(privateTargetHits, 0, 'the private redirect target must never be requested');
  } finally {
    if (previousOrigin === undefined) delete process.env.MARROW_SPECIMEN_ORIGIN;
    else process.env.MARROW_SPECIMEN_ORIGIN = previousOrigin;
    await Promise.all([
      new Promise<void>((resolve, reject) => redirector.close((error) => error ? reject(error) : resolve())),
      new Promise<void>((resolve, reject) => privateTarget.close((error) => error ? reject(error) : resolve())),
    ]);
  }
});
