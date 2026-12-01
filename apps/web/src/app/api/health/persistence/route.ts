import { NextResponse } from 'next/server';
import { createBerthSession, getBerthState } from '@marrow/core';

export const dynamic = 'force-dynamic';

function productionOnly(): NextResponse | null {
  return process.env.VERCEL_ENV === 'production'
    ? null
    : NextResponse.json({ error: 'persistence check is production only' }, { status: 404 });
}

export async function POST() {
  const blocked = productionOnly();
  if (blocked) return blocked;
  const state = await createBerthSession();
  return NextResponse.json({ sessionId: state.sessionId });
}

export async function GET(request: Request) {
  const blocked = productionOnly();
  if (blocked) return blocked;
  const sessionId = new URL(request.url).searchParams.get('sessionId') ?? '';
  const state = await getBerthState(sessionId);
  return NextResponse.json({
    found: state.sessionId === sessionId,
    manifestCount: state.manifests.length,
    activeStateId: state.activeStateId,
  });
}
