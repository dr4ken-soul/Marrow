import test from 'node:test';
import assert from 'node:assert/strict';
import { withRetries } from './retry.ts';

test('returns the first successful result without retrying', async () => {
  let calls = 0;
  const result = await withRetries(async () => {
    calls += 1;
    return 'ok';
  }, { retries: 3 });
  assert.equal(result, 'ok');
  assert.equal(calls, 1);
});

test('retries a failing operation until it succeeds', async () => {
  let calls = 0;
  const result = await withRetries(async () => {
    calls += 1;
    if (calls < 3) throw new Error('transient');
    return 'ok';
  }, { retries: 3, delayMs: 1 });
  assert.equal(result, 'ok');
  assert.equal(calls, 3);
});

test('throws the last error after the retry budget is exhausted', async () => {
  let calls = 0;
  await assert.rejects(
    () => withRetries(async () => {
      calls += 1;
      throw new Error(`attempt ${calls} failed`);
    }, { retries: 2, delayMs: 1 }),
    /attempt 3 failed/,
  );
  assert.equal(calls, 3);
});

test('reports every attempt number to the observer', async () => {
  const attempts: number[] = [];
  await withRetries(async () => { throw new Error('nope'); }, {
    retries: 2,
    delayMs: 1,
    onAttempt: (attempt) => { attempts.push(attempt); },
  }).catch(() => undefined);
  assert.deepEqual(attempts, [1, 2, 3]);
});
