import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import { executeLiveTool } from './liveMcpRunner.ts';
import type { CompiledRun } from '../types/index.ts';

function formRun(origin: string): CompiledRun {
  const ariaAnchors = [
    {
      id: 'input-container-id', role: 'textbox', name: 'Container ID',
      locator: 'role=textbox[name="Container ID"]', dataLocator: '[data-anchor-id="input-container-id"]',
      disabled: false, isDestructive: false, inputType: 'text',
      formField: { name: 'containerId', required: true, schema: { type: 'string' as const, pattern: '[A-Z]{4}[0-9]{7}', minLength: 11, maxLength: 11 } },
    },
    {
      id: 'input-weight', role: 'spinbutton', name: 'Weight in tons',
      locator: 'role=spinbutton[name="Weight in tons"]', dataLocator: '[data-anchor-id="input-weight"]',
      disabled: false, isDestructive: false, inputType: 'number',
      formField: { name: 'weightTons', required: true, schema: { type: 'number' as const, minimum: 0.1, maximum: 100 } },
    },
    {
      id: 'continue', role: 'button', name: 'Continue', locator: 'role=button[name="Continue"]',
      dataLocator: '[data-anchor-id="continue"]', disabled: false, isDestructive: false,
    },
  ];
  return {
    id: 'form-runner-fixture', targetUrl: `${origin}/specimen`, targetName: 'Form fixture',
    status: 'ready', synthesisMode: 'deterministic', createdAt: new Date().toISOString(),
    states: [
      { id: 'ManifestWizardStep1', domStateHash: 'before', label: 'Step 1', routeUrl: `${origin}/specimen`, ariaAnchors, isInitial: true, isFinal: false, earsRequirements: [], position: { x: 0, y: 0 } },
      { id: 'ManifestWizardStep2', domStateHash: 'after', label: 'Step 2', routeUrl: `${origin}/specimen`, ariaAnchors: [], isInitial: false, isFinal: false, earsRequirements: [], position: { x: 0, y: 0 } },
    ],
    transitions: [{ id: 'continue', fromStateId: 'ManifestWizardStep1', toStateId: 'ManifestWizardStep2', event: 'continue', requiresApproval: false, anchorId: 'continue', mcpToolName: 'continue' }],
    tools: [{
      name: 'continue', description: 'Continue with a valid manifest',
      inputSchema: {
        type: 'object',
        properties: {
          containerId: { type: 'string', pattern: '[A-Z]{4}[0-9]{7}', minLength: 11, maxLength: 11 },
          weightTons: { type: 'number', minimum: 0.1, maximum: 100 },
        },
        required: ['containerId', 'weightTons'], additionalProperties: false,
      },
      fromStateId: 'ManifestWizardStep1', toStateId: 'ManifestWizardStep2', requiresApproval: false,
      anchorId: 'continue', locator: 'role=button[name="Continue"]', dataLocator: '[data-anchor-id="continue"]',
      argumentLocators: {
        containerId: { locator: 'role=textbox[name="Container ID"]', dataLocator: '[data-anchor-id="input-container-id"]', inputType: 'text' },
        weightTons: { locator: 'role=spinbutton[name="Weight in tons"]', dataLocator: '[data-anchor-id="input-weight"]', inputType: 'number' },
      },
    }],
    earsMarkdown: '', scxmlXml: '', mcpServerCode: '', kiroPowerManifestJson: '{}',
    pbtReport: { passed: true, runsExecuted: 100, invariantsChecked: [], counterexamples: [], seed: 1, durationMs: 0 },
  };
}

async function withFormFixture(run: (origin: string, requestCount: () => number) => Promise<void>): Promise<void> {
  let requests = 0;
  const html = `<!doctype html><html><head><title>Form runner</title></head>
    <body data-berth-state="ManifestWizardStep1">
      <label>Container ID <input name="containerId" data-anchor-id="input-container-id"></label>
      <label>Weight in tons <input name="weightTons" type="number" data-anchor-id="input-weight"></label>
      <button type="button" data-anchor-id="continue">Continue</button>
      <script>
        document.querySelector('button').addEventListener('click', () => {
          const id = document.querySelector('[name="containerId"]').value;
          const weight = document.querySelector('[name="weightTons"]').value;
          document.body.dataset.berthState = id === 'TEST1234567' && weight === '12.5'
            ? 'ManifestWizardStep2' : 'ArgumentError';
        });
      </script>
    </body></html>`;
  const server: Server = createServer((_request, response) => {
    requests += 1;
    response.writeHead(200, { 'content-type': 'text/html' });
    response.end(html);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Fixture did not bind');
  const origin = `http://127.0.0.1:${address.port}`;
  const previous = process.env.MARROW_SPECIMEN_ORIGIN;
  process.env.MARROW_SPECIMEN_ORIGIN = origin;
  try {
    await run(origin, () => requests);
  } finally {
    if (previous === undefined) delete process.env.MARROW_SPECIMEN_ORIGIN;
    else process.env.MARROW_SPECIMEN_ORIGIN = previous;
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test('live runner fills compiled arguments and observes the resulting DOM state', async () => {
  await withFormFixture(async (origin) => {
    const result = await executeLiveTool({
      run: formRun(origin), toolName: 'continue', args: { containerId: 'TEST1234567', weightTons: 12.5 },
    });
    assert.equal(result.activeStateId, 'ManifestWizardStep2');
    assert.deepEqual((result.jsonRpcRequest.params as { arguments: unknown }).arguments, { containerId: 'TEST1234567', weightTons: 12.5 });
  });
});

test('live runner does not confuse different numbered wizard source states', async () => {
  await withFormFixture(async (origin) => {
    const run = formRun(origin);
    run.tools[0]!.fromStateId = 'ManifestWizardStep2';
    run.transitions = [];
    await assert.rejects(() => executeLiveTool({
      run, toolName: 'continue', args: { containerId: 'TEST1234567', weightTons: 12.5 },
    }), /Source state mismatch/i);
  });
});

test('live runner rejects invalid arguments before launching a browser request', async () => {
  await withFormFixture(async (origin, requestCount) => {
    await assert.rejects(() => executeLiveTool({
      run: formRun(origin), toolName: 'continue', args: { containerId: 'bad', weightTons: 12.5 },
    }), /containerId/i);
    assert.equal(requestCount(), 0);
  });
});
