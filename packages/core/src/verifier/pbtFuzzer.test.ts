import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyStatechart } from './pbtFuzzer.ts';
import type { CompiledTool, ScxmlState, ScxmlTransition } from '../types/index.ts';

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

test('detects a modal state with no path back to the initial state', () => {
  const states = [state('A', true), state('B'), state('Trap')];
  const transitions: ScxmlTransition[] = [
    { id: 't1', fromStateId: 'A', toStateId: 'B', event: 'open', requiresApproval: false, anchorId: 'a', mcpToolName: 'open' },
    { id: 't2', fromStateId: 'B', toStateId: 'Trap', event: 'trap', requiresApproval: false, anchorId: 'b', mcpToolName: 'trap' },
  ];
  const report = verifyStatechart({ states, transitions, runs: 10 });
  assert.equal(report.passed, false);
  assert.ok(report.counterexamples.some((item) => item.invariant === 'no-dead-end-traps'));
});

test('detects a reachable cycle that can never return to the initial state', () => {
  const states = [state('A', true), state('B'), state('C')];
  const transitions: ScxmlTransition[] = [
    { id: 't1', fromStateId: 'A', toStateId: 'B', event: 'open', requiresApproval: false, anchorId: 'a', mcpToolName: 'open' },
    { id: 't2', fromStateId: 'B', toStateId: 'C', event: 'next', requiresApproval: false, anchorId: 'b', mcpToolName: 'next' },
    { id: 't3', fromStateId: 'C', toStateId: 'B', event: 'loop', requiresApproval: false, anchorId: 'c', mcpToolName: 'loop' },
  ];
  const report = verifyStatechart({ states, transitions, runs: 10 });
  assert.equal(report.passed, false);
  assert.ok(report.counterexamples.some((item) =>
    item.invariant === 'no-dead-end-traps' && item.sequence.includes('B')));
  assert.ok(report.counterexamples.some((item) =>
    item.invariant === 'no-dead-end-traps' && item.sequence.includes('C')));
});

test('keeps guardrail preservation and schema bounds invariants checked', () => {
  const states = [state('A', true), state('B')];
  const transitions: ScxmlTransition[] = [
    { id: 't1', fromStateId: 'A', toStateId: 'B', event: 'void', requiresApproval: true, anchorId: 'a', mcpToolName: 'void_manifest' },
    { id: 't2', fromStateId: 'B', toStateId: 'A', event: 'back', requiresApproval: false, anchorId: 'b', mcpToolName: 'back' },
  ];
  const report = verifyStatechart({
    states,
    transitions,
    tools: [{
      name: 'void_manifest', description: 'void', inputSchema: {
        type: 'object',
        properties: { approvalToken: { type: 'string', pattern: '^VOID$' } },
        required: ['approvalToken'],
      },
      fromStateId: 'A', toStateId: 'B', requiresApproval: true, anchorId: 'a', locator: 'role=button[name="Void"]',
    }],
    runs: 50,
  });
  assert.deepEqual(report.counterexamples, []);
  assert.ok(report.invariantsChecked.includes('guardrail-preservation'));
  assert.ok(report.invariantsChecked.includes('input-schema-bounds'));
});

test('flags a guarded transition whose MCP tool is not marked as requiring approval', () => {
  const states = [state('A', true), state('B')];
  const transitions: ScxmlTransition[] = [
    { id: 't1', fromStateId: 'A', toStateId: 'B', event: 'void', requiresApproval: true, anchorId: 'a', mcpToolName: 'void_manifest' },
    { id: 't2', fromStateId: 'B', toStateId: 'A', event: 'back', requiresApproval: false, anchorId: 'b', mcpToolName: 'back' },
  ];
  const report = verifyStatechart({
    states,
    transitions,
    tools: [{
      name: 'void_manifest', description: 'void', inputSchema: { type: 'object', properties: {} },
      fromStateId: 'A', toStateId: 'B', requiresApproval: false, anchorId: 'a', locator: 'role=button[name="Void"]',
    }],
    runs: 10,
  });
  assert.equal(report.passed, false);
  assert.ok(report.counterexamples.some((item) => item.invariant === 'guardrail-preservation'));
});

test('flags an approval-requiring tool with no guarded transition', () => {
  const states = [state('A', true), state('B')];
  const transitions: ScxmlTransition[] = [
    { id: 't1', fromStateId: 'A', toStateId: 'B', event: 'next', requiresApproval: false, anchorId: 'a', mcpToolName: 'next' },
    { id: 't2', fromStateId: 'B', toStateId: 'A', event: 'back', requiresApproval: false, anchorId: 'b', mcpToolName: 'back' },
  ];
  const report = verifyStatechart({
    states,
    transitions,
    tools: [{
      name: 'next', description: 'next', inputSchema: { type: 'object', properties: {} },
      fromStateId: 'A', toStateId: 'B', requiresApproval: true, anchorId: 'a', locator: 'role=button[name="Next"]',
    }],
    runs: 10,
  });
  assert.equal(report.passed, false);
  assert.ok(report.counterexamples.some((item) => item.invariant === 'guardrail-preservation'));
});
