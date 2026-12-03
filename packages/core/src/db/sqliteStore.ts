import * as local from './localStore.ts';
import * as remote from './supabaseStore.ts';
import type {
  BerthState,
  CompiledRun,
  CompiledRunSummary,
  CompileJob,
  CompileJobPatch,
  CrewEvent,
} from '../types/index.ts';

export { classifyDestructive } from './localStore.ts';
export { supabaseConfigured } from './supabaseStore.ts';
export type { MarrowStats } from './localStore.ts';

export function persistenceMode(): 'supabase' | 'sqlite' {
  if ((process.env.MARROW_PERSISTENCE ?? '').toLowerCase() === 'local') return 'sqlite';
  return remote.supabaseConfigured() ? 'supabase' : 'sqlite';
}

export async function saveRun(run: CompiledRun): Promise<CompiledRun> {
  return persistenceMode() === 'supabase' ? remote.saveRun(run) : local.saveRun(run);
}

export async function getRun(id: string): Promise<CompiledRun | null> {
  return persistenceMode() === 'supabase' ? remote.getRun(id) : local.getRun(id);
}

export async function listRuns(limit = 50): Promise<CompiledRunSummary[]> {
  return persistenceMode() === 'supabase' ? remote.listRuns(limit) : local.listRuns(limit);
}

export async function getStats() {
  return persistenceMode() === 'supabase' ? remote.getStats() : local.getStats();
}

export async function getBerthState(sessionId: string): Promise<BerthState> {
  return persistenceMode() === 'supabase' ? remote.getBerthState(sessionId) : local.getBerthState(sessionId);
}

export async function createBerthSession(sessionId?: string): Promise<BerthState> {
  return persistenceMode() === 'supabase' ? remote.createBerthSession(sessionId) : local.createBerthSession(sessionId);
}

export async function updateBerthState(state: BerthState): Promise<BerthState> {
  return persistenceMode() === 'supabase' ? remote.updateBerthState(state) : local.updateBerthState(state);
}

export async function resetBerthState(sessionId: string): Promise<BerthState> {
  return persistenceMode() === 'supabase' ? remote.resetBerthState(sessionId) : local.resetBerthState(sessionId);
}

export async function appendCrewEvent(event: Omit<CrewEvent, 'id' | 'createdAt'>): Promise<CrewEvent> {
  return persistenceMode() === 'supabase' ? remote.appendCrewEvent(event) : local.appendCrewEvent(event);
}

export async function listCrewEvents(limit = 50): Promise<CrewEvent[]> {
  return persistenceMode() === 'supabase' ? remote.listCrewEvents(limit) : local.listCrewEvents(limit);
}

export async function resetBerthSessionState(sessionId: string): Promise<BerthState> {
  return persistenceMode() === 'supabase'
    ? remote.resetBerthSessionState(sessionId)
    : local.resetBerthSessionState(sessionId);
}

export async function saveCompileJob(job: CompileJob): Promise<CompileJob> {
  return persistenceMode() === 'supabase' ? remote.saveCompileJob(job) : local.saveCompileJob(job);
}

export async function getCompileJob(id: string): Promise<CompileJob | null> {
  return persistenceMode() === 'supabase' ? remote.getCompileJob(id) : local.getCompileJob(id);
}

export async function updateCompileJob(id: string, patch: CompileJobPatch): Promise<CompileJob | null> {
  return persistenceMode() === 'supabase'
    ? remote.updateCompileJob(id, patch)
    : local.updateCompileJob(id, patch);
}

export async function listCompileJobs(limit = 50): Promise<CompileJob[]> {
  return persistenceMode() === 'supabase' ? remote.listCompileJobs(limit) : local.listCompileJobs(limit);
}

export async function pruneCompileJobs(keep = 50): Promise<number> {
  return persistenceMode() === 'supabase' ? remote.pruneCompileJobs(keep) : local.pruneCompileJobs(keep);
}

/**
 * Stable, sortable-ish identifier for a compile job. The random suffix prevents
 * guessable job ids; the timestamp prefix keeps ids readable in logs.
 */
export function createCompileJobId(): string {
  return `job_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
