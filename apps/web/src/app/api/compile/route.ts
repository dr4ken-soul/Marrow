import { NextResponse, type NextRequest } from 'next/server';
import { compileTarget, listRuns } from '@marrow/core';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET() {
  const runs = await listRuns(1);
  const latest = runs[0];
  return NextResponse.json({
    runId: latest?.id ?? null,
    status: latest?.status ?? 'idle',
    targetUrl: latest?.targetUrl ?? null,
    stateCount: latest?.stateCount ?? 0,
    transitionCount: latest?.transitionCount ?? 0,
    guardedCount: latest?.guardedCount ?? 0,
    pbtPassed: latest?.pbtPassed ?? null,
    createdAt: latest?.createdAt ?? null,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { targetUrl?: string; maxDepth?: number };
    const requested = body.targetUrl?.trim() || 'berth';
    const origin = process.env.MARROW_SPECIMEN_ORIGIN || request.nextUrl.origin;
    const targetUrl = requested === 'berth' ? `${origin.replace(/\/$/, '')}/specimen` : requested;
    // Crawling uses isolated browser contexts so probe clicks never mutate a
    // judge's Berth session. Live execution is the only path that reuses it.
    const run = await compileTarget(targetUrl, { maxDepth: body.maxDepth ?? 3 });
    return NextResponse.json({ runId: run.id, status: run.status });
  } catch (error) {
    console.error('[marrow] compile failed', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Compile failed' },
      { status: 400 },
    );
  }
}
