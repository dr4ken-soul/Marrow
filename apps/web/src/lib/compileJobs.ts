import {
  createCompileJobId,
  getCompileJob,
  listCompileJobs,
  pruneCompileJobs,
  saveCompileJob,
  updateCompileJob,
} from '@marrow/core';
import type { CompileJob, CompileStage } from '@marrow/core';

export type { CompileJob, CompileStage };

const MAX_JOBS = 50;

/**
 * Compile jobs live in the persistence layer (SQLite or Supabase), not in process
 * memory. Serverless isolates are recycled between requests, so an in-memory map
 * would 404 on every `GET /api/compile?jobId=` poll and make cancel a no-op.
 */
export async function createJob(targetUrl: string): Promise<CompileJob> {
  const now = new Date().toISOString();
  const job: CompileJob = {
    id: createCompileJobId(),
    targetUrl,
    stage: 'queued',
    cancelled: false,
    attempts: 0,
    createdAt: now,
    updatedAt: now,
  };
  await saveCompileJob(job);
  await pruneCompileJobs(MAX_JOBS);
  return job;
}

export async function getJob(id: string): Promise<CompileJob | null> {
  return getCompileJob(id);
}

export async function listJobs(limit = MAX_JOBS): Promise<CompileJob[]> {
  return listCompileJobs(limit);
}

export async function cancelJob(id: string): Promise<CompileJob | null> {
  const job = await getCompileJob(id);
  if (!job) return null;
  const cancelled = await updateCompileJob(id, { cancelled: true, stage: 'cancelled' });
  return cancelled;
}

export async function updateJob(id: string, patch: Partial<CompileJob>): Promise<CompileJob | null> {
  return updateCompileJob(id, patch);
}
