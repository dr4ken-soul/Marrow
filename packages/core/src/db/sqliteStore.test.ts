import test from 'node:test';
import assert from 'node:assert/strict';
import { createBerthSession, getBerthState, resetBerthState, updateBerthState, saveRun, getRun, listRuns, getStats } from './sqliteStore.ts';
import type { CompiledRun } from '../types/index.ts';

test('berth sessions are isolated and resettable', () => {
  const first = createBerthSession('test-session-a');
  const second = createBerthSession('test-session-b');
  assert.notEqual(first.sessionId, second.sessionId);
  first.activeStateId = 'VoidManifestConfirm';
  updateBerthState(first);
  assert.equal(getBerthState('test-session-a').activeStateId, 'VoidManifestConfirm');
  assert.equal(getBerthState('test-session-b').activeStateId, 'LedgerView');
  resetBerthState('test-session-a');
  assert.equal(getBerthState('test-session-a').activeStateId, 'LedgerView');
});

test('compiled runs persist with summaries and stats', () => {
  const run: CompiledRun = {
    id: 'unit-test-run', targetUrl: 'http://localhost:3000/specimen', targetName: 'Berth',
    status: 'ready', synthesisMode: 'deterministic', states: [], transitions: [
      { id: 't', fromStateId: 'A', toStateId: 'B', event: 'void', requiresApproval: true, anchorId: 'x', mcpToolName: 'void_manifest' },
    ],
    tools: [], scxmlXml: '<scxml />', earsMarkdown: '', mcpServerCode: '', kiroPowerManifestJson: '',
    pbtReport: { runsExecuted: 100, passed: true, invariantsChecked: [], counterexamples: [], seed: 1, durationMs: 1 },
    createdAt: new Date().toISOString(),
  };
  saveRun(run);
  assert.equal(getRun('unit-test-run')?.status, 'ready');
  assert.ok(listRuns().some((summary) => summary.id === 'unit-test-run'));
  assert.ok(getStats().targetsCompiled >= 1);
});
