import test from 'node:test';
import assert from 'node:assert/strict';
import { generateToolArguments } from './pbtFuzzer.ts';
import type { CompiledTool } from '../types/index.ts';


test('generated Berth arguments satisfy container, vessel and tonnage schemas', () => {
  const tool: CompiledTool = {
    name: 'continue', description: 'continue',
    inputSchema: {
      type: 'object',
      properties: {
        containerId: { type: 'string', pattern: '[A-Z]{4}[0-9]{7}', minLength: 11, maxLength: 11 },
        vessel: { type: 'string', minLength: 1 },
        weightTons: { type: 'number', minimum: 0.1, maximum: 100000 },
      },
      required: ['containerId', 'vessel', 'weightTons'],
    },
    fromStateId: 'A', toStateId: 'B', requiresApproval: false, anchorId: 'a', locator: 'role=button[name="Continue"]',
  };
  const args = generateToolArguments(tool);
  assert.match(String(args.containerId), /^[A-Z]{4}[0-9]{7}$/);
  assert.equal(String(args.containerId).length, 11);
  assert.ok(String(args.vessel).length >= 1);
  assert.ok((args.weightTons as number) >= 0.1);
});

test('generated tool arguments respect integer, boolean, enum and maximum bounds', () => {
  const tool: CompiledTool = {
    name: 'submit_manifest', description: 'submit',
    inputSchema: {
      type: 'object',
      properties: {
        weight: { type: 'integer', minimum: 1, maximum: 40 },
        confirmed: { type: 'boolean' },
        status: { type: 'string', enum: ['hold', 'cleared'] },
        code: { type: 'string', pattern: '^[A-Z]{3}$' },
      },
      required: ['weight', 'confirmed', 'status', 'code'],
    },
    fromStateId: 'A', toStateId: 'B', requiresApproval: false, anchorId: 'a', locator: 'role=button[name="Submit"]',
  };
  for (let index = 0; index < 50; index += 1) {
    const args = generateToolArguments(tool);
    assert.ok(Number.isInteger(args.weight), 'weight must be an integer');
    assert.ok((args.weight as number) >= 1 && (args.weight as number) <= 40, 'weight out of bounds');
    assert.equal(typeof args.confirmed, 'boolean');
    assert.ok(['hold', 'cleared'].includes(String(args.status)));
    assert.match(String(args.code), /^[A-Z]{3}$/);
  }
});
