import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (process.env.VERCEL_ENV !== 'production') {
    return NextResponse.json({ error: 'selftest is production only' }, { status: 404 });
  }
  const origin = new URL(request.url).origin;
  const checks: Record<string, number> = {};
  for (const path of ['/api/health', '/specimen', '/api/runs']) {
    try {
      const response = await fetch(`${origin}${path}`, { cache: 'no-store' });
      checks[path] = response.status;
    } catch {
      checks[path] = 0;
    }
  }
  let persistencePassed = false;
  try {
    const created = await fetch(`${origin}/api/health/persistence`, { method: 'POST' });
    const body = await created.json() as { sessionId?: string };
    if (created.status === 200 && body.sessionId) {
      const read = await fetch(`${origin}/api/health/persistence?sessionId=${encodeURIComponent(body.sessionId)}`);
      const persisted = await read.json() as { found?: boolean; manifestCount?: number };
      persistencePassed = read.status === 200 && persisted.found === true && (persisted.manifestCount ?? 0) > 0;
    }
  } catch {
    persistencePassed = false;
  }
  const passed = Object.values(checks).every((status) => status === 200) && persistencePassed;
  return NextResponse.json({ passed, checks, persistencePassed });
}
