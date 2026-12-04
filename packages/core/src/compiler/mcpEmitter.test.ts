import test from 'node:test';
import assert from 'node:assert/strict';
import { emitFiles } from './mcpEmitter.ts';
import type { CompiledRun } from '../types/index.ts';

const run: CompiledRun = {
  id: 'test-run', targetUrl: 'http://localhost:3000/specimen', targetName: 'Berth',
  status: 'ready', synthesisMode: 'deterministic', states: [], transitions: [],
  tools: [{ name: 'void_manifest', description: 'Void a manifest', inputSchema: { type: 'object', properties: { approvalToken: { type: 'string' } }, required: ['approvalToken'] }, fromStateId: 'A', toStateId: 'B', requiresApproval: true, anchorId: 'x', locator: '[data-anchor-id="x"]' }],
  scxmlXml: '<scxml />', earsMarkdown: '# EARS', mcpServerCode: '', kiroPowerManifestJson: '',
  pbtReport: { runsExecuted: 100, passed: true, invariantsChecked: [], counterexamples: [], seed: 1, durationMs: 1 },
  createdAt: new Date().toISOString(),
};

test('emits complete export bundle', () => {
  const files = emitFiles(run);
  assert.deepEqual(Object.keys(files).sort(), ['README.md', 'SKILL.md', 'package.json', 'pbt.test.ts', 'plugin.json', 'server.ts', 'spec.ears.md', 'statechart.scxml', 'tsconfig.json'].sort());
  assert.match(files['server.ts'], /StdioServerTransport/);
  assert.match(files['server.ts'], /GUARDRAIL_APPROVAL_REQUIRED/);
  assert.equal(JSON.parse(files['plugin.json']).name, 'marrow-test-run');
  assert.match(files['pbt.test.ts'], /fast-check/);
});

test('generated server fills tool arguments into matching controls before clicking', () => {
  const files = emitFiles({
    ...run,
    tools: [{
      name: 'submit_manifest', description: 'Submit', inputSchema: {
        type: 'object', properties: { containerId: { type: 'string' } }, required: ['containerId'],
      },
      fromStateId: 'A', toStateId: 'B', requiresApproval: false, anchorId: 'submit',
      locator: 'role=button[name="Submit Manifest"]', dataLocator: '[data-anchor-id="submit"]',
    }],
  });
  assert.match(files['server.ts'], /containerId/);
  assert.match(files['server.ts'], /fill\(/);
  assert.match(files['server.ts'], /data-anchor-id/);
});

test('generated server reports the observed DOM state instead of the compiled destination', () => {
  const files = emitFiles(run);
  assert.match(files['server.ts'], /observedState/);
  assert.match(files['server.ts'], /data-berth-state/);
});

test('generated server preserves argument types, constraints and requiredness', () => {
  const files = emitFiles({
    ...run,
    tools: [{
      name: 'submit', description: 'Submit',
      inputSchema: {
        type: 'object',
        properties: {
          containerId: { type: 'string', pattern: '[A-Z]{4}[0-9]{7}', minLength: 11, maxLength: 11 },
          weight: { type: 'integer', minimum: 1, maximum: 40 },
          confirmed: { type: 'boolean' },
          status: { type: 'string', enum: ['hold', 'cleared'] },
        },
        required: ['containerId', 'weight', 'confirmed', 'status'],
        additionalProperties: false,
      },
      fromStateId: 'A', toStateId: 'B', requiresApproval: false,
      anchorId: 'submit', locator: 'role=button[name="Submit"]',
    }],
  });
  assert.match(files['server.ts'], /z\.number\(\)\.int\(\)\.min\(1\)\.max\(40\)/);
  assert.match(files['server.ts'], /z\.boolean\(\)/);
  assert.match(files['server.ts'], /z\.enum\(\["hold","cleared"\]\)/);
  assert.match(files['server.ts'], /minLength|\.min\(11\)/);
  assert.match(files['server.ts'], /maxLength|\.max\(11\)/);
  assert.doesNotMatch(files['server.ts'], /confirmed: z\.string\(\)/);
});

test('generated server synchronizes source state and exported PBT covers all invariants', () => {
  const files = emitFiles(run);
  assert.match(files['server.ts'], /function findStatePath/);
  assert.match(files['server.ts'], /syncToState/);
  assert.match(files['server.ts'], /Source state mismatch/);
  for (const invariant of ['reachability', 'no-dead-end-traps', 'guardrail-preservation', 'input-schema-bounds']) {
    assert.ok(files['pbt.test.ts'].includes(invariant), `missing exported invariant ${invariant}`);
  }
});
