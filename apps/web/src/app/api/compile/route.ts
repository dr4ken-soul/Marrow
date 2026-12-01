import { NextResponse, type NextRequest } from 'next/server';
import { compileTarget, listRuns } from '@marrow/core';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET() {
  return NextResponse.json({ runs: await listRuns() });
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
