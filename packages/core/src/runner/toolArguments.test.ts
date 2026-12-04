import test from 'node:test';
import assert from 'node:assert/strict';
import { assertToolArguments } from './toolArguments.ts';
import type { CompiledTool } from '../types/index.ts';

const tool: CompiledTool = {
  name: 'continue', description: 'Continue',
  inputSchema: {
    type: 'object',
    properties: {
      containerId: { type: 'string', pattern: '[A-Z]{4}[0-9]{7}', minLength: 11, maxLength: 11 },
      weightTons: { type: 'number', minimum: 0.1, maximum: 100 },
      confirmed: { type: 'boolean' },
    },
    required: ['containerId', 'weightTons'],
    additionalProperties: false,
  },
  fromStateId: 'A', toStateId: 'B', requiresApproval: false,
  anchorId: 'continue', locator: 'role=button[name="Continue"]',
};

test('accepts arguments that satisfy the compiled schema', () => {
  assert.doesNotThrow(() => assertToolArguments(tool, {
    containerId: 'TEST1234567', weightTons: 12.5, confirmed: true,
  }));
});

test('rejects missing, malformed, out-of-range, wrongly typed and unknown arguments', () => {
  assert.throws(() => assertToolArguments(tool, { weightTons: 12.5 }), /containerId.*required/i);
  assert.throws(() => assertToolArguments(tool, { containerId: 'bad', weightTons: 12.5 }), /containerId/i);
  assert.throws(() => assertToolArguments(tool, { containerId: 'TEST1234567', weightTons: 0 }), /weightTons/i);
  assert.throws(() => assertToolArguments(tool, { containerId: 'TEST1234567', weightTons: 101 }), /weightTons/i);
  assert.throws(() => assertToolArguments(tool, { containerId: 'TEST1234567', weightTons: 12.5, confirmed: 'yes' }), /confirmed/i);
  assert.throws(() => assertToolArguments(tool, { containerId: 'TEST1234567', weightTons: 12.5, unexpected: true }), /unexpected/i);
});
