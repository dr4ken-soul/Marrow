import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';

const base = process.env.BASE_URL ?? 'http://localhost:3000';
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const runs = await fetch(`${base}/api/runs`).then((response) => response.json()) as {
  runs: Array<{ id: string; status: string; stateCount: number }>;
};
const summary = runs.runs.find((run) => run.status === 'ready' && run.stateCount >= 5) ?? runs.runs[0];
assert.ok(summary, 'No compiled run is available for export verification');

const response = await fetch(`${base}/api/exports/${summary.id}/download`);
assert.equal(response.status, 200, `Export download failed with ${response.status}`);
const zip = await JSZip.loadAsync(await response.arrayBuffer());
const directory = await mkdtemp(path.join(tmpdir(), 'marrow-export-'));
for (const [name, entry] of Object.entries(zip.files)) {
  if (entry.dir) continue;
  await writeFile(path.join(directory, name), await entry.async('nodebuffer'));
}
await symlink(path.join(repoRoot, 'node_modules'), path.join(directory, 'node_modules'), 'dir');

execFileSync('npx', ['tsc', '-p', path.join(directory, 'tsconfig.json'), '--noEmit'], {
  cwd: repoRoot,
  stdio: 'inherit',
});
execFileSync('npx', ['tsx', '--test', path.join(directory, 'pbt.test.ts')], {
  cwd: repoRoot,
  stdio: 'inherit',
});
console.log(`EXPORT VERIFIED: ${summary.id}`);
console.log(`EXPORT DIRECTORY: ${directory}`);
