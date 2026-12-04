import test from 'node:test';
import assert from 'node:assert/strict';
import { findStatePath } from './stateSync.ts';
import type { ScxmlTransition } from '../types/index.ts';

const transitions: ScxmlTransition[] = [
  { id: 't1', fromStateId: 'A', toStateId: 'B', event: 'next', requiresApproval: false, anchorId: 'go-b', mcpToolName: 'go_b' },
  { id: 't2', fromStateId: 'B', toStateId: 'C', event: 'next', requiresApproval: false, anchorId: 'go-c', mcpToolName: 'go_c' },
  { id: 't3', fromStateId: 'C', toStateId: 'B', event: 'back', requiresApproval: false, anchorId: 'back-b', mcpToolName: 'back_b' },
];

test('finds the shortest transition path between two states', () => {
  assert.deepEqual(findStatePath(transitions, 'A', 'C'), ['go-b', 'go-c']);
  assert.deepEqual(findStatePath(transitions, 'B', 'C'), ['go-c']);
});

test('returns an empty path when the states are identical', () => {
  assert.deepEqual(findStatePath(transitions, 'B', 'B'), []);
});

test('returns null when the target state is unreachable', () => {
  assert.equal(findStatePath(transitions, 'C', 'A'), null);
});
