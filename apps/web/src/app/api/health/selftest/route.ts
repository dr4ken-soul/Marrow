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
  const passed = Object.values(checks).every((status) => status === 200);
  return NextResponse.json({ passed, checks });
}
