import test from 'node:test';
import assert from 'node:assert/strict';
import { compileTarget } from './pipeline.ts';
import type { CrawlResult } from './types/index.ts';

const crawl: CrawlResult = {
  targetUrl: 'http://localhost:3000/specimen',
  targetName: 'Berth',
  states: [{
    id: 'LedgerView', label: 'Ledger', routeUrl: '/', isFinal: false,
    ariaAnchors: [], domStateHash: 'hash',
  }],
  edges: [],
};

test('retries a failed crawl and reports every attempt', async () => {
  let calls = 0;
  const attempts: number[] = [];
  const run = await compileTarget('http://localhost:3000/specimen', {
    retries: 2,
    onAttempt: (attempt) => { attempts.push(attempt); },
    crawlProvider: async () => {
      calls += 1;
      if (calls < 2) throw new Error('crawl failed');
      return crawl;
    },
  });
  assert.equal(calls, 2);
  assert.deepEqual(attempts, [1, 2]);
  assert.equal(run.status, 'ready');
});

test('gives up after the configured number of retries', async () => {
  await assert.rejects(
    () => compileTarget('http://localhost:3000/specimen', {
      retries: 1,
      crawlProvider: async () => { throw new Error('crawl failed'); },
    }),
    /crawl failed/i,
  );
});
