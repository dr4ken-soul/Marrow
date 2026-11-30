import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyStatechart } from './pbtFuzzer.ts';
import type { ScxmlState, ScxmlTransition } from '../types/index.ts';

function state(id: string, isInitial = false): ScxmlState {
  return { id, label: id, routeUrl: '/', isInitial, isFinal: false, ariaAnchors: [], earsRequirements: [], domStateHash: id, position: { x: 0, y: 0 } };
}

test('verifies a reachable statechart with no guard bypass', () => {
  const states = [state('A', true), state('B')];
  const transitions: ScxmlTransition[] = [
    { id: 't1', fromStateId: 'A', toStateId: 'B', event: 'next', requiresApproval: false, anchorId: 'a', mcpToolName: 'next' },
    { id: 't2', fromStateId: 'B', toStateId: 'A', event: 'back', requiresApproval: false, anchorId: 'b', mcpToolName: 'back' },
  ];
  const report = verifyStatechart({ states, transitions, seed: 42, runs: 100 });
  assert.equal(report.passed, true);
  assert.equal(report.runsExecuted, 200);
  assert.deepEqual(report.counterexamples, []);
});

test('detects unreachable states', () => {
  const states = [state('A', true), state('B'), state('Orphan')];
  const transitions: ScxmlTransition[] = [
    { id: 't1', fromStateId: 'A', toStateId: 'B', event: 'next', requiresApproval: false, anchorId: 'a', mcpToolName: 'next' },
  ];
  const report = verifyStatechart({ states, transitions, runs: 10 });
  assert.equal(report.passed, false);
  assert.ok(report.counterexamples.some((item) => item.invariant === 'reachability'));
});
