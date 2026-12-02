import { NextResponse, type NextRequest } from 'next/server';
import { compileTarget, listRuns } from '@marrow/core';
import { cancelJob, createJob, getJob, updateJob } from '@/lib/compileJobs';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET(request: NextRequest) {
  const jobId = request.nextUrl.searchParams.get('jobId');
  if (jobId) {
    const job = getJob(jobId);
    if (!job) return NextResponse.json({ error: 'Unknown compile job' }, { status: 404 });
    return NextResponse.json({
      jobId: job.id,
      status: job.stage,
      runId: job.runId ?? null,
      error: job.error ?? null,
      createdAt: job.createdAt,
    });
  }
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

export async function DELETE(request: NextRequest) {
  const jobId = request.nextUrl.searchParams.get('jobId');
  if (!jobId) return NextResponse.json({ error: 'jobId is required' }, { status: 400 });
  const job = cancelJob(jobId);
  if (!job) return NextResponse.json({ error: 'Unknown compile job' }, { status: 404 });
  return NextResponse.json({ jobId: job.id, status: job.stage });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { targetUrl?: string; maxDepth?: number; sync?: boolean };
    const requested = body.targetUrl?.trim() || 'berth';
    const origin = process.env.MARROW_SPECIMEN_ORIGIN || request.nextUrl.origin;
    const targetUrl = requested === 'berth' ? `${origin.replace(/\/$/, '')}/specimen` : requested;

    if (body.sync) {
      const run = await compileTarget(targetUrl, { maxDepth: body.maxDepth ?? 3 });
      return NextResponse.json({ runId: run.id, status: run.status });
    }

    const job = createJob(targetUrl);
    void (async () => {
      try {
        const run = await compileTarget(targetUrl, {
          maxDepth: body.maxDepth ?? 3,
          onStage: (stage) => {
            const current = getJob(job.id);
            if (!current || current.cancelled) return;
            updateJob(job.id, { stage });
          },
          isCancelled: () => getJob(job.id)?.cancelled === true,
        });
        const current = getJob(job.id);
        if (current?.cancelled) {
          updateJob(job.id, { stage: 'cancelled' });
          return;
        }
        updateJob(job.id, { stage: run.status === 'error' ? 'error' : 'ready', runId: run.id, error: run.errorMessage });
      } catch (error) {
        const cancelled = getJob(job.id)?.cancelled === true;
        updateJob(job.id, {
          stage: cancelled ? 'cancelled' : 'error',
          error: error instanceof Error ? error.message : 'Compile failed',
        });
      }
    })();

    return NextResponse.json({ jobId: job.id, status: job.stage }, { status: 202 });
  } catch (error) {
    console.error('[marrow] compile failed', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Compile failed' },
      { status: 400 },
    );
  }
}
