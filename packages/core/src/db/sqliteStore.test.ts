import test from 'node:test';
import assert from 'node:assert/strict';
import { createBerthSession, getBerthState, resetBerthState, updateBerthState, saveRun, getRun, listRuns, getStats } from './sqliteStore.ts';
import type { CompiledRun } from '../types/index.ts';

test('berth sessions are isolated and resettable', async () => {
  const first = await createBerthSession('test-session-a');
  const second = await createBerthSession('test-session-b');
  assert.notEqual(first.sessionId, second.sessionId);
  first.activeStateId = 'VoidManifestConfirm';
  await updateBerthState(first);
  assert.equal((await getBerthState('test-session-a')).activeStateId, 'VoidManifestConfirm');
  assert.equal((await getBerthState('test-session-b')).activeStateId, 'LedgerView');
  await resetBerthState('test-session-a');
  assert.equal((await getBerthState('test-session-a')).activeStateId, 'LedgerView');
});

test('compiled runs persist with summaries and stats', async () => {
  const run: CompiledRun = {
    id: 'unit-test-run', targetUrl: 'http://localhost:3000/specimen', targetName: 'Berth',
    status: 'ready', synthesisMode: 'deterministic', states: [], transitions: [
      { id: 't', fromStateId: 'A', toStateId: 'B', event: 'void', requiresApproval: true, anchorId: 'x', mcpToolName: 'void_manifest' },
    ],
    tools: [], scxmlXml: '<scxml />', earsMarkdown: '', mcpServerCode: '', kiroPowerManifestJson: '',
    pbtReport: { runsExecuted: 100, passed: true, invariantsChecked: [], counterexamples: [], seed: 1, durationMs: 1 },
    createdAt: new Date().toISOString(),
  };
  await saveRun(run);
  assert.equal((await getRun('unit-test-run'))?.status, 'ready');
  assert.ok((await listRuns()).some((summary) => summary.id === 'unit-test-run'));
  assert.ok((await getStats()).targetsCompiled >= 1);
});
