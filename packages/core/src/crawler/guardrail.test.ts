import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyDestructive, requiresApprovalForTool } from './guardrail.ts';

test('classifies destructive labels', () => {
  assert.equal(classifyDestructive('Void Manifest').isDestructive, true);
  assert.equal(classifyDestructive('Delete record').isDestructive, true);
  assert.equal(classifyDestructive('Submit payment').isDestructive, true);
  assert.equal(classifyDestructive('Inspect').isDestructive, false);
  assert.equal(classifyDestructive('Register Manifest').isDestructive, false);
});

test('tool name guard check', () => {
  assert.equal(requiresApprovalForTool('void_manifest'), true);
  assert.equal(requiresApprovalForTool('release_hold'), false);
});
