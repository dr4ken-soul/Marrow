import { NextResponse, type NextRequest } from 'next/server';
import { after } from 'next/server';
import { compileTarget, listRuns } from '@marrow/core';
import { cancelJob, createJob, getJob, listJobs, updateJob } from '@/lib/compileJobs';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET(request: NextRequest) {
  const jobId = request.nextUrl.searchParams.get('jobId');
  if (jobId) {
    const job = await getJob(jobId);
    if (!job) return NextResponse.json({ error: 'Unknown compile job' }, { status: 404 });
    return NextResponse.json({
      jobId: job.id,
      status: job.stage,
      runId: job.runId ?? null,
      error: job.error ?? null,
      cancelled: job.cancelled,
      attempts: job.attempts,
      createdAt: job.createdAt,
      updatedAt: job.updatedAt,
    });
  }

  const jobList = await listJobs();
  const active = jobList.find((job) => job.stage !== 'ready' && job.stage !== 'error' && job.stage !== 'cancelled');
  if (active) {
    return NextResponse.json({
      jobId: active.id,
      status: active.stage,
      runId: active.runId ?? null,
      error: active.error ?? null,
      cancelled: active.cancelled,
      attempts: active.attempts,
      createdAt: active.createdAt,
      updatedAt: active.updatedAt,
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
  const job = await cancelJob(jobId);
  if (!job) return NextResponse.json({ error: 'Unknown compile job' }, { status: 404 });
  return NextResponse.json({ jobId: job.id, status: job.stage });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      targetUrl?: string;
      maxDepth?: number;
      sync?: boolean;
      jobId?: string;
      retry?: boolean;
    };
    const requested = body.targetUrl?.trim() || 'berth';
    const origin = process.env.MARROW_SPECIMEN_ORIGIN || request.nextUrl.origin;
    const targetUrl = requested === 'berth' ? `${origin.replace(/\/$/, '')}/specimen` : requested;

    if (body.sync) {
      const run = await compileTarget(targetUrl, { maxDepth: body.maxDepth ?? 3 });
      return NextResponse.json({ runId: run.id, status: run.status });
    }

    // Retry path: reuse the same job id so the client keeps one handle, reset the
    // stage and bump the attempt counter.
    let job;
    let attempt = 0;
    if (body.retry && body.jobId) {
      const existing = await getJob(body.jobId);
      if (!existing) return NextResponse.json({ error: 'Unknown compile job' }, { status: 404 });
      attempt = existing.attempts + 1;
      job = (await updateJob(existing.id, {
        stage: 'queued',
        cancelled: false,
        attempts: attempt,
        error: undefined,
        runId: undefined,
      })) ?? existing;
    } else {
      job = await createJob(targetUrl);
    }

    // `after` keeps the compile running after the response is flushed. Without it
    // the serverless function is frozen the moment the response is sent.
    after(async () => {
      try {
        const run = await compileTarget(targetUrl, {
          maxDepth: body.maxDepth ?? 3,
          retries: 2,
          onStage: (stage) => {
            void updateJob(job.id, { stage }).catch(() => undefined);
          },
          onAttempt: (attempt) => {
            void updateJob(job.id, { attempts: attempt }).catch(() => undefined);
          },
          isCancelled: async () => (await getJob(job.id))?.cancelled === true,
        });
        const current = await getJob(job.id);
        if (current?.cancelled) {
          await updateJob(job.id, { stage: 'cancelled' });
          return;
        }
        await updateJob(job.id, {
          stage: run.status === 'error' ? 'error' : 'ready',
          runId: run.id,
          error: run.errorMessage,
        });
      } catch (error) {
        const cancelled = (await getJob(job.id))?.cancelled === true;
        await updateJob(job.id, {
          stage: cancelled ? 'cancelled' : 'error',
          error: error instanceof Error ? error.message : 'Compile failed',
        });
      }
    });

    return NextResponse.json(
      { jobId: job.id, status: job.stage, attempts: attempt },
      { status: 202 },
    );
  } catch (error) {
    console.error('[marrow] compile failed', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Compile failed' },
      { status: 400 },
    );
  }
}
