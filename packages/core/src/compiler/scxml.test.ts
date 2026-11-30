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

test('generates EARS requirements', () => {
  const graph = buildGraph(fixture());
  const markdown = generateEars(graph.states, graph.transitions);
  assert.match(markdown, /WHEN the target enters LedgerView/);
  assert.match(markdown, /require explicit approval/);
});
