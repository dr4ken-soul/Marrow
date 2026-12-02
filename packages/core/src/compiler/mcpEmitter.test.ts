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
