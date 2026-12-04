import test from 'node:test';
import assert from 'node:assert/strict';
import { buildGraph } from './scxmlBuilder.ts';
import { generateEars } from './earsGenerator.ts';
import type { CrawlResult } from '../types/index.ts';

function fixture(): CrawlResult {
  return {
    targetUrl: 'http://localhost:3000/specimen',
    targetName: 'Berth',
    states: [
      { id: 'LedgerView', domStateHash: 'a', label: 'Ledger View', routeUrl: '/specimen', isFinal: false, ariaAnchors: [{ id: 'register-manifest', role: 'button', name: 'Register Manifest', locator: '[data-anchor-id="register-manifest"]', disabled: false, isDestructive: false }] },
      { id: 'ManifestWizardStep1', domStateHash: 'b', label: 'Wizard Step 1', routeUrl: '/specimen', isFinal: false, ariaAnchors: [] },
      { id: 'VoidManifestConfirm', domStateHash: 'c', label: 'Void Confirm', routeUrl: '/specimen', isFinal: true, ariaAnchors: [{ id: 'confirm-void', role: 'button', name: 'Confirm Void', locator: '[data-anchor-id="confirm-void"]', disabled: false, isDestructive: true }] },
    ],
    edges: [
      { fromStateId: 'LedgerView', toStateId: 'ManifestWizardStep1', event: 'Register Manifest', anchorId: 'register-manifest', requiresApproval: false },
      { fromStateId: 'LedgerView', toStateId: 'VoidManifestConfirm', event: 'Void Manifest', anchorId: 'register-manifest', requiresApproval: true },
    ],
  };
}

test('builds valid SCXML with guarded transitions', () => {
  const graph = buildGraph(fixture());
  assert.equal(graph.states.length, 3);
  assert.equal(graph.transitions.length, 2);
  assert.match(graph.scxmlXml, /<scxml xmlns="http:\/\/www.w3.org\/ns\/scxml"/);
  assert.match(graph.scxmlXml, /cond="marrow.approved"/);
  assert.equal(graph.tools.find((tool) => tool.name === 'void_manifest')?.requiresApproval, true);
});

test('gives duplicate row actions unique MCP tool and transition identities', () => {
  const crawl = fixture();
  crawl.states[0]!.ariaAnchors = [
    { id: 'inspect-BRTH1100236', role: 'button', name: 'Inspect', locator: 'role=row[name*="BRTH"] >> role=button[name="Inspect"]', disabled: false, isDestructive: false },
    { id: 'inspect-GLNX7014458', role: 'button', name: 'Inspect', locator: 'role=row[name*="GLNX"] >> role=button[name="Inspect"]', disabled: false, isDestructive: false },
  ];
  crawl.edges = [
    { fromStateId: 'LedgerView', toStateId: 'ManifestWizardStep1', event: 'Inspect', anchorId: 'inspect-BRTH1100236', requiresApproval: false },
    { fromStateId: 'LedgerView', toStateId: 'ManifestWizardStep1', event: 'Inspect', anchorId: 'inspect-GLNX7014458', requiresApproval: false },
  ];
  const graph = buildGraph(crawl);
  assert.deepEqual(graph.tools.map((tool) => tool.name), ['inspect_brth1100236', 'inspect_glnx7014458']);
  assert.equal(new Set(graph.transitions.map((transition) => transition.id)).size, 2);
  assert.equal(new Set(graph.tools.map((tool) => tool.name)).size, 2);
});

test('compiles source-state form controls into typed tool arguments and locators', () => {
  const crawl = fixture();
  crawl.states[1]!.ariaAnchors = [
    {
      id: 'input-container-id', role: 'textbox', name: 'Container ID',
      locator: 'role=textbox[name="Container ID"]', dataLocator: '[data-anchor-id="input-container-id"]',
      disabled: false, isDestructive: false, inputType: 'text',
      formField: { name: 'containerId', required: true, schema: { type: 'string', pattern: '[A-Z]{4}[0-9]{7}' } },
    },
    {
      id: 'input-weight', role: 'spinbutton', name: 'Weight',
      locator: 'role=spinbutton[name="Weight"]', dataLocator: '[data-anchor-id="input-weight"]',
      disabled: false, isDestructive: false, inputType: 'number',
      formField: { name: 'weightTons', required: true, schema: { type: 'number', minimum: 0.1, maximum: 100 } },
    },
    {
      id: 'wizard-continue', role: 'button', name: 'Continue', locator: 'role=button[name="Continue"]',
      disabled: false, isDestructive: false,
    },
  ];
  crawl.edges.push({ fromStateId: 'ManifestWizardStep1', toStateId: 'LedgerView', event: 'Continue', anchorId: 'wizard-continue', requiresApproval: false });
  const graph = buildGraph(crawl);
  const tool = graph.tools.find((item) => item.name === 'continue');
  assert.ok(tool);
  assert.deepEqual(tool.inputSchema, {
    type: 'object',
    properties: {
      containerId: { type: 'string', pattern: '[A-Z]{4}[0-9]{7}' },
      weightTons: { type: 'number', minimum: 0.1, maximum: 100 },
    },
    required: ['containerId', 'weightTons'],
    additionalProperties: false,
  });
  assert.deepEqual(tool.argumentLocators, {
    containerId: { locator: 'role=textbox[name="Container ID"]', dataLocator: '[data-anchor-id="input-container-id"]', inputType: 'text' },
    weightTons: { locator: 'role=spinbutton[name="Weight"]', dataLocator: '[data-anchor-id="input-weight"]', inputType: 'number' },
  });
});

test('generates EARS requirements', () => {
  const graph = buildGraph(fixture());
  const markdown = generateEars(graph.states, graph.transitions);
  assert.match(markdown, /WHEN the target enters LedgerView/);
  assert.match(markdown, /require explicit approval/);
});
