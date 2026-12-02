export type CompileStage = 'queued' | 'crawling' | 'compiling' | 'fuzzing' | 'ready' | 'error' | 'cancelled';

export interface CompileJob {
  id: string;
  targetUrl: string;
  stage: CompileStage;
  runId?: string;
  error?: string;
  cancelled: boolean;
  createdAt: string;
}

const jobs = new Map<string, CompileJob>();
const MAX_JOBS = 50;

export function createJob(targetUrl: string): CompileJob {
  const job: CompileJob = {
    id: randomId(),
    targetUrl,
    stage: 'queued',
    cancelled: false,
    createdAt: new Date().toISOString(),
  };
  jobs.set(job.id, job);
  if (jobs.size > MAX_JOBS) {
    const oldest = [...jobs.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
    if (oldest) jobs.delete(oldest.id);
  }
  return job;
}

export function getJob(id: string): CompileJob | undefined {
  return jobs.get(id);
}

export function cancelJob(id: string): CompileJob | undefined {
  const job = jobs.get(id);
  if (job) {
    job.cancelled = true;
    if (job.stage !== 'ready' && job.stage !== 'error') job.stage = 'cancelled';
  }
  return job;
}

export function updateJob(id: string, patch: Partial<CompileJob>): CompileJob | undefined {
  const job = jobs.get(id);
  if (!job) return undefined;
  Object.assign(job, patch);
  return job;
}

function randomId(): string {
  return `job_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
