import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCompileJobId,
  getCompileJob,
  listCompileJobs,
  pruneCompileJobs,
  saveCompileJob,
  updateCompileJob,
} from './sqliteStore.ts';
import type { CompileJob } from '../types/index.ts';

function makeJob(id: string, createdAt: string): CompileJob {
  return {
    id,
    targetUrl: 'http://localhost:3000/specimen',
    stage: 'queued',
    cancelled: false,
    attempts: 0,
    createdAt,
    updatedAt: createdAt,
  };
}

test('compile jobs survive a fresh read from the persistence layer', async () => {
  const job = makeJob('job-persist-1', '2026-12-02T00:00:00.000Z');
  await saveCompileJob(job);

  const loaded = await getCompileJob('job-persist-1');
  assert.ok(loaded, 'job should be readable back');
  assert.equal(loaded!.id, 'job-persist-1');
  assert.equal(loaded!.stage, 'queued');
  assert.equal(loaded!.cancelled, false);
  assert.equal(loaded!.attempts, 0);
  assert.equal(loaded!.targetUrl, 'http://localhost:3000/specimen');
});

test('compile job stage transitions are persisted and merged', async () => {
  const job = makeJob('job-persist-2', '2026-12-02T00:01:00.000Z');
  await saveCompileJob(job);

  const crawling = await updateCompileJob('job-persist-2', { stage: 'crawling' });
  assert.equal(crawling?.stage, 'crawling');

  const ready = await updateCompileJob('job-persist-2', {
    stage: 'ready',
    runId: 'run-xyz',
    attempts: 1,
  });
  assert.equal(ready?.stage, 'ready');
  assert.equal(ready?.runId, 'run-xyz');
  assert.equal(ready?.attempts, 1);
  // The patch merges: fields not in the patch keep their previous value.
  assert.equal(ready?.targetUrl, 'http://localhost:3000/specimen');
  assert.notEqual(ready?.updatedAt, job.createdAt, 'updatedAt must be refreshed');

  const reread = await getCompileJob('job-persist-2');
  assert.equal(reread?.runId, 'run-xyz');
  assert.equal(reread?.stage, 'ready');
});

test('cancel marks a job so a running compile can observe it', async () => {
  await saveCompileJob(makeJob('job-persist-3', '2026-12-02T00:02:00.000Z'));
  const cancelled = await updateCompileJob('job-persist-3', {
    cancelled: true,
    stage: 'cancelled',
  });
  assert.equal(cancelled?.cancelled, true);
  assert.equal((await getCompileJob('job-persist-3'))?.cancelled, true);
});

test('compile job listing is newest first and pruning drops the oldest', async () => {
  for (let i = 0; i < 4; i += 1) {
    await saveCompileJob(makeJob(`job-prune-${i}`, `2026-12-02T01:0${i}:00.000Z`));
  }
  const listed = await listCompileJobs(10);
  const pruneIds = listed.filter((job) => job.id.startsWith('job-prune-')).map((job) => job.id);
  assert.deepEqual(pruneIds, ['job-prune-3', 'job-prune-2', 'job-prune-1', 'job-prune-0']);

  const removed = await pruneCompileJobs(2);
  assert.ok(removed >= 2, 'pruning should remove rows beyond the keep window');
  const after = await listCompileJobs(10);
  const remaining = after.filter((job) => job.id.startsWith('job-prune-')).map((job) => job.id);
  assert.deepEqual(remaining, ['job-prune-3', 'job-prune-2']);
});

test('compile job ids are unique and prefixed', () => {
  const a = createCompileJobId();
  const b = createCompileJobId();
  assert.match(a, /^job_[a-z0-9]+_[a-z0-9]{6}$/);
  assert.notEqual(a, b);
});
