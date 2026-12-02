import * as local from './localStore.ts';
import * as remote from './supabaseStore.ts';
import type {
  BerthState,
  CompiledRun,
  CompiledRunSummary,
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
