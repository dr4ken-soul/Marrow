// Marrow Watcher app backend.
//
// Runs as the Kiro Crew app's backend process (manifest: backend.entryPoint).
// It answers the dashboard page and the drift cron with REAL data from a
// running Marrow deployment: the same /api/runs, /api/drift and
// /api/crew-events routes the web workbench uses. Nothing here is a stub.
//
// The deployment it talks to is resolved in this order:
//   1. MARROW_API_URL in the environment (containers, CI, self-hosted setups)
//   2. $KIROCREW_HOME/marrow/api-base (a file the operator can write)
//   3. the public Marrow deployment
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { homedir } from 'node:os';

const DEFAULT_BASE = 'https://marrow-iota.vercel.app';
const BASE_PREFIX = '/api/apps/marrow-watcher';

/** Resolve the Marrow deployment this watcher reports on. */
async function resolveBase() {
  const fromEnv = process.env.MARROW_API_URL;
  if (fromEnv && fromEnv.trim()) return fromEnv.trim().replace(/\/+$/, '');
  const home = process.env.KIROCREW_HOME ?? join(homedir(), '.kiro', 'crew');
  try {
    const file = await readFile(join(home, 'marrow', 'api-base'), 'utf8');
    const value = file.trim();
    if (value) return value.replace(/\/+$/, '');
  } catch {
    // No operator override: fall through to the public deployment.
  }
  return DEFAULT_BASE;
}

/** Map a request path to the Marrow deployment route it proxies. */
function upstreamPath(pathname) {
  let path = pathname;
  if (path.startsWith(BASE_PREFIX)) path = path.slice(BASE_PREFIX.length) || '/';
  if (path === '/') path = '/api/health';
  if (path.startsWith('/api/')) return path;
  return `/api${path.startsWith('/') ? path : `/${path}`}`;
}

async function proxy(base, path) {
  const response = await fetch(`${base}${path}`, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(120000),
  });
  const text = await response.text();
  let body = text;
  try {
    body = JSON.stringify(JSON.parse(text));
  } catch {
    // Not JSON (an error page): pass the text through unchanged.
  }
  return { status: response.status, body };
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  const send = (status, body, type = 'application/json') => {
    response.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
    response.end(body);
  };

  try {
    if (url.pathname === '/health' || url.pathname === `${BASE_PREFIX}/health`) {
      send(200, JSON.stringify({ status: 'ok', app: 'marrow-watcher' }));
      return;
    }

    const base = await resolveBase();
    const path = upstreamPath(url.pathname);

    if (path === '/api/health') {
      const result = await proxy(base, path);
      send(result.status, result.body);
      return;
    }

    if (path === '/api/runs' || path === '/api/drift' || path.startsWith('/api/crew-events')) {
      const result = await proxy(base, path + url.search);
      send(result.status, result.body);
      return;
    }

    // The cron route the dashboard page and the agent cron both call.
    if (path === '/api/crons/marrow-drift-check') {
      const result = await proxy(base, '/api/drift');
      send(result.status, result.body);
      return;
    }

    send(404, JSON.stringify({ error: `Unknown route ${url.pathname}` }));
  } catch (error) {
    send(502, JSON.stringify({
      error: 'Marrow deployment unreachable',
      detail: error instanceof Error ? error.message : String(error),
    }));
  }
});

const port = Number(process.env.PORT ?? 0);
server.listen(port, '127.0.0.1', () => {
  const address = server.address();
  const bound = typeof address === 'object' && address ? address.port : port;
  console.log(`marrow-watcher backend listening on 127.0.0.1:${bound}`);
});

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 2000).unref();
  });
}
