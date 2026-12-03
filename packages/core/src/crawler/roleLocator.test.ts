import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRoleLocator,
  escapeLocatorName,
  groupByRoleAndName,
  selectDisambiguationToken,
} from './roleLocator.ts';

test('unique accessible names produce an exact role locator', () => {
  const plan = buildRoleLocator({
    role: 'button',
    name: 'Register Manifest',
    groupSize: 1,
    siblingIndex: 0,
  });
  assert.equal(plan.locator, 'role=button[name="Register Manifest"]');
  assert.equal(plan.strategy, 'role-exact');
});

test('locator names escape embedded double quotes and backslashes', () => {
  assert.equal(escapeLocatorName('Say "hi"'), 'Say \\"hi\\"');
  assert.equal(escapeLocatorName('back\\slash'), 'back\\\\slash');
  const plan = buildRoleLocator({ role: 'button', name: 'Say "hi"', groupSize: 1, siblingIndex: 0 });
  assert.equal(plan.locator, 'role=button[name="Say \\"hi\\""]');
});

test('ambiguous names without a scope fall back to a positional nth locator', () => {
  const plan = buildRoleLocator({
    role: 'button',
    name: 'Inspect',
    groupSize: 4,
    siblingIndex: 2,
  });
  assert.equal(plan.locator, 'role=button[name="Inspect"] >> nth=2');
  assert.equal(plan.strategy, 'role-nth');
});

test('ambiguous names with a unique ancestor scope produce a chained role locator', () => {
  const plan = buildRoleLocator({
    role: 'button',
    name: 'Inspect',
    groupSize: 4,
    siblingIndex: 0,
    scope: { role: 'row', token: 'BRTH1100236' },
  });
  assert.equal(plan.locator, 'role=row[name*="BRTH1100236"] >> role=button[name="Inspect"]');
  assert.equal(plan.strategy, 'role-scoped');
});

test('disambiguation token is the first word unique among same-role ancestors', () => {
  const rowNames = [
    'BRTH1100236 Aster Mariner 31.2 Hold BL-2026-00421 Inspect',
    'GLNX7014458 Cordoba Trader 24.1 Hold BL-2026-00419 Inspect',
    'MRDW4821930 Aster Mariner 18.4 Pending BL-2026-00418 Inspect',
    'SHIP3398871 Northern Light 9.7 Cleared BL-2026-00420 Inspect',
  ];
  assert.equal(selectDisambiguationToken(rowNames, rowNames[0]!), 'BRTH1100236');
  assert.equal(selectDisambiguationToken(rowNames, rowNames[2]!), 'MRDW4821930');
});

test('disambiguation token is undefined when no word is unique', () => {
  const cellNames = ['Inspect', 'Inspect', 'Inspect', 'Inspect'];
  assert.equal(selectDisambiguationToken(cellNames, 'Inspect'), undefined);
});

test('grouping collapses identical role and name pairs into deterministic groups', () => {
  const groups = groupByRoleAndName([
    { role: 'button', name: 'Inspect' },
    { role: 'button', name: 'Inspect' },
    { role: 'button', name: 'Void Manifest' },
  ]);
  assert.equal(groups.size, 2);
  assert.equal(groups.get('button|Inspect')?.length, 2);
  assert.equal(groups.get('button|Void Manifest')?.length, 1);
});
