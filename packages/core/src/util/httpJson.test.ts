import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { requestJson } from './httpJson.ts';

async function listen(handler: http.RequestListener): Promise<{ origin: string; close: () => Promise<void> }> {
  const server = http.createServer(handler);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  return {
    origin: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

test('follows a redirect to a public target', async () => {
  const target = await listen((_request, response) => {
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end(JSON.stringify({ ok: true }));
  });
  const redirector = await listen((_request, response) => {
    response.writeHead(302, { location: `${target.origin}/payload` });
    response.end();
  });
  try {
    const response = await requestJson(`${redirector.origin}/start`, { allowPrivate: true, allowPrivateRedirect: true });
    assert.equal(response.status, 200);
    assert.deepEqual(JSON.parse(response.text), { ok: true });
  } finally {
    await redirector.close();
    await target.close();
  }
});

test('blocks a redirect that points at a private address', async () => {
  const redirector = await listen((_request, response) => {
    response.writeHead(302, { location: 'http://169.254.169.254/latest/meta-data' });
    response.end();
  });
  try {
    await assert.rejects(
      () => requestJson(`${redirector.origin}/start`, { allowPrivate: true }),
      /redirect|private|metadata|blocked/i,
    );
  } finally {
    await redirector.close();
  }
});

test('stops after too many redirects', async () => {
  const redirector = await listen((_request, response) => {
    response.writeHead(302, { location: '/loop' });
    response.end();
  });
  try {
    await assert.rejects(() => requestJson(`${redirector.origin}/loop`, { allowPrivate: true, allowPrivateRedirect: true }), /redirect/i);
  } finally {
    await redirector.close();
  }
});

test('blocks a redirect hostname that resolves to a private address', async () => {
  const redirector = await listen((_request, response) => {
    response.writeHead(302, { location: 'http://public-looking.example/metadata' });
    response.end();
  });
  try {
    await assert.rejects(
      () => requestJson(`${redirector.origin}/start`, {
        allowPrivate: true,
        resolveAddresses: async () => [{ address: '127.0.0.1', family: 4 }],
      }),
      /Blocked private or metadata address: 127\.0\.0\.1/,
    );
  } finally {
    await redirector.close();
  }
});
