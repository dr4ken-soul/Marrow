import { NextResponse, type NextRequest } from 'next/server';
import { compileTarget, listRuns } from '@marrow/core';
import { corsPreflight, withCors } from '@/lib/cors';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function OPTIONS() {
  return corsPreflight();
}

export async function GET(request: NextRequest) {
  let seedError: string | undefined;
  if (!(await listRuns(20)).some((summary) => summary.stateCount >= 5)) {
    const origin = process.env.MARROW_SPECIMEN_ORIGIN || request.nextUrl.origin;
    try {
      await compileTarget(`${origin.replace(/\/$/, '')}/specimen`, { maxDepth: 2 });
    } catch (error) {
      seedError = error instanceof Error ? error.message : 'Seed compile failed';
    }
  }
  return NextResponse.json({ runs: await listRuns(), seedError }, { headers: withCors() });
}
