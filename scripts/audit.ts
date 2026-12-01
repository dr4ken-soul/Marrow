import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { getRun, listRuns, emitFiles } from '@marrow/core';

const checks: string[] = [];
async function check(name: string, fn: () => void | Promise<void>) {
  try { await fn(); checks.push(`PASS ${name}`); console.log(`PASS ${name}`); }
  catch (error) { checks.push(`FAIL ${name}`); console.error(`FAIL ${name}`, error); process.exitCode = 1; }
}

const gitignore = readFileSync('.gitignore', 'utf8');
await check('.kiro is not ignored', () => assert.ok(!/(^|\n)\/?\.kiro/.test(gitignore)));
await check('.env is ignored and example is allowed', () => {
  assert.match(gitignore, /^\.env$/m);
  assert.match(gitignore, /!\*\*\/\.env\.example/);
});

await check('no em dashes in UI source', () => {
  const walk = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
    const path = resolve(dir, name);
    return statSync(path).isDirectory() ? walk(path) : path.endsWith('.tsx') ? [path] : [];
  });
  const offenders = walk('apps/web/src').filter((path) => readFileSync(path, 'utf8').includes('—'));
  assert.deepEqual(offenders, []);
});

await check('no lucide-react or emoji in application source', () => {
  const walk = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
    const path = resolve(dir, name);
    return statSync(path).isDirectory() ? walk(path) : /\.(ts|tsx)$/.test(path) ? [path] : [];
  });
  const files = [...walk('apps/web/src'), ...walk('apps/crew-app/ui/src')];
  const offenders = files.filter((path) => {
    const text = readFileSync(path, 'utf8');
    return text.includes('lucide-react') || /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(text);
  });
  assert.deepEqual(offenders, []);
});

await check('generated MCP server typechecks with tsc --noEmit', async () => {
  const summary = (await listRuns(1))[0];
  assert.ok(summary, 'no compiled run available');
  const run = (await getRun(summary.id))!;
  const files = emitFiles(run);
  const dir = resolve('.audit/export');
  mkdirSync(dir, { recursive: true });
  for (const [name, content] of Object.entries(files)) writeFileSync(resolve(dir, name), content);
  writeFileSync(resolve(dir, 'tsconfig.json'), JSON.stringify({
    compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', strict: true, skipLibCheck: true, noEmit: true, esModuleInterop: true, types: ['node'] },
    include: ['*.ts'],
  }, null, 2));
  execFileSync('npx', ['tsc', '-p', resolve(dir, 'tsconfig.json')], { stdio: 'pipe' });
});

console.log(`AUDIT SUMMARY: ${checks.filter((line) => line.startsWith('PASS')).length}/${checks.length} passed`);
