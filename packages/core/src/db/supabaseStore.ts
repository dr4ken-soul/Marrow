import { randomUUID } from 'node:crypto';
import { request as httpRequest, type IncomingMessage } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { BERTH_BASELINE } from '../crawler/guardrail.ts';
import type {
  BerthManifest,
  BerthState,
  CompiledRun,
  CompiledRunSummary,
  CompileJob,
  CompileJobPatch,
  CompileStage,
  CrewEvent,
} from '../types/index.ts';

const baseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, '');
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export function supabaseConfigured(): boolean {
  return Boolean(baseUrl && serviceKey);
}

async function request<T>(path: string, init: RequestInit = {}, prefer?: string): Promise<T> {
  if (!baseUrl || !serviceKey) throw new Error('Supabase is not configured');
  const headers = new Headers(init.headers);
  headers.set('apikey', serviceKey);
  headers.set('authorization', `Bearer ${serviceKey}`);
  headers.set('content-type', 'application/json');
  if (prefer) headers.set('prefer', prefer);
  const target = new URL(`${baseUrl}/rest/v1/${path}`);
  const { status, text } = await new Promise<{ status: number; text: string }>((resolve, reject) => {
    const transport = target.protocol === 'https:' ? httpsRequest : httpRequest;
    const req = (transport as typeof httpRequest)(target, {
      method: init.method ?? 'GET',
      headers: Object.fromEntries(headers.entries()),
    }, (response: IncomingMessage) => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk: string) => { body += chunk; });
      response.on('end', () => resolve({ status: response.statusCode ?? 0, text: body }));
    });
    req.on('error', reject);
    req.setTimeout(20000, () => req.destroy(new Error('Supabase request timed out')));
    if (init.body) req.write(String(init.body));
    req.end();
  });
  if (status < 200 || status >= 300) {
    throw new Error(`Supabase request failed (${status}): ${text.slice(0, 240)}`);
  }
  if (!text) return undefined as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`Supabase returned invalid JSON (${status})`);
  }
}

function summary(run: CompiledRun): CompiledRunSummary {
  return {
    id: run.id,
    targetUrl: run.targetUrl,
    targetName: run.targetName,
    status: run.status,
    stateCount: run.states.length,
    transitionCount: run.transitions.length,
    guardedCount: run.transitions.filter((transition) => transition.requiresApproval).length,
    pbtPassed: run.pbtReport ? run.pbtReport.passed : null,
    createdAt: run.createdAt,
  };
}

export async function saveRun(run: CompiledRun): Promise<CompiledRun> {
  await request('runs?on_conflict=id', {
    method: 'POST',
    body: JSON.stringify([{
      id: run.id,
      target_url: run.targetUrl,
      target_name: run.targetName,
      status: run.status,
      payload: run,
      created_at: run.createdAt,
    }]),
  }, 'resolution=merge-duplicates,return=minimal');
  return run;
}

export async function getRun(id: string): Promise<CompiledRun | null> {
  const rows = await request<Array<{ payload: CompiledRun }>>(
    `runs?id=eq.${encodeURIComponent(id)}&select=payload&limit=1`,
  );
  return rows[0]?.payload ?? null;
}

export async function listRuns(limit = 50): Promise<CompiledRunSummary[]> {
  const rows = await request<Array<{ payload: CompiledRun }>>(
    `runs?select=payload&order=created_at.desc&limit=${limit}`,
  );
  return rows.map((row) => summary(row.payload));
}

export interface MarrowStats {
  targetsCompiled: number;
  scxmlTransitionsVerified: number;
  pbtCasesExecuted: number;
  guardedActionsFlagged: number;
}

export async function getStats(): Promise<MarrowStats> {
  const rows = await request<Array<{ payload: CompiledRun }>>('runs?select=payload');
  const runs = rows.map((row) => row.payload);
  return {
    targetsCompiled: runs.length,
    scxmlTransitionsVerified: runs.reduce((sum, run) => sum + run.transitions.length, 0),
    pbtCasesExecuted: runs.reduce((sum, run) => sum + (run.pbtReport?.runsExecuted ?? 0), 0),
    guardedActionsFlagged: runs.reduce(
      (sum, run) => sum + run.transitions.filter((transition) => transition.requiresApproval).length,
      0,
    ),
  };
}

async function ensureTemplates(): Promise<void> {
  const rows = await request<Array<{ container_id: string }>>('berth_templates?select=container_id&limit=1');
  if (rows.length > 0) return;
  await request('berth_templates?on_conflict=container_id', {
    method: 'POST',
    body: JSON.stringify(BERTH_BASELINE.map((manifest) => ({ container_id: manifest.containerId, payload: manifest }))),
  }, 'resolution=ignore-duplicates,return=minimal');
}

async function loadManifests(sessionId: string): Promise<BerthManifest[]> {
  const rows = await request<Array<{ payload: BerthManifest }>>(
    `berth_manifests?session_id=eq.${encodeURIComponent(sessionId)}&select=payload&order=container_id.asc`,
  );
  if (rows.length > 0) return rows.map((row) => row.payload);

  await ensureTemplates();
  const templates = await request<Array<{ payload: BerthManifest }>>('berth_templates?select=payload');
  if (templates.length > 0) {
    await request('berth_manifests?on_conflict=session_id,container_id', {
      method: 'POST',
      body: JSON.stringify(templates.map((row) => ({
        session_id: sessionId,
        container_id: row.payload.containerId,
        payload: row.payload,
      }))),
    }, 'resolution=ignore-duplicates,return=minimal');
  }
  return templates.map((row) => row.payload);
}

export async function getBerthState(sessionId: string): Promise<BerthState> {
  const rows = await request<Array<Record<string, unknown>>>(
    `berth_sessions?session_id=eq.${encodeURIComponent(sessionId)}&select=*&limit=1`,
  );
  const row = rows[0];
  if (!row) return createBerthSession(sessionId);
  return {
    sessionId,
    manifests: await loadManifests(sessionId),
    activeStateId: String(row.active_state_id ?? 'LedgerView'),
    selectedContainerId: row.selected_container_id ? String(row.selected_container_id) : undefined,
    draft: (row.draft ?? undefined) as BerthState['draft'],
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

export async function createBerthSession(sessionId: string = randomUUID()): Promise<BerthState> {
  await request('berth_sessions?on_conflict=session_id', {
    method: 'POST',
    body: JSON.stringify([{
      session_id: sessionId,
      active_state_id: 'LedgerView',
      selected_container_id: null,
      draft: null,
      updated_at: new Date().toISOString(),
    }]),
  }, 'resolution=ignore-duplicates,return=minimal');
  await loadManifests(sessionId);
  return getBerthState(sessionId);
}

export async function updateBerthState(state: BerthState): Promise<BerthState> {
  await request(`berth_sessions?session_id=eq.${encodeURIComponent(state.sessionId)}`, {
    method: 'PATCH',
    body: JSON.stringify({
      active_state_id: state.activeStateId,
      selected_container_id: state.selectedContainerId ?? null,
      draft: state.draft ?? null,
      updated_at: new Date().toISOString(),
    }),
  }, 'return=minimal');
  await request(`berth_manifests?session_id=eq.${encodeURIComponent(state.sessionId)}`, { method: 'DELETE' }, 'return=minimal');
  if (state.manifests.length > 0) {
    await request('berth_manifests', {
      method: 'POST',
      body: JSON.stringify(state.manifests.map((manifest) => ({
        session_id: state.sessionId,
        container_id: manifest.containerId,
        payload: manifest,
      }))),
    }, 'return=minimal');
  }
  return getBerthState(state.sessionId);
}

export async function resetBerthState(sessionId: string): Promise<BerthState> {
  await request(`berth_manifests?session_id=eq.${encodeURIComponent(sessionId)}`, { method: 'DELETE' }, 'return=minimal');
  await request(`berth_sessions?session_id=eq.${encodeURIComponent(sessionId)}`, {
    method: 'PATCH',
    body: JSON.stringify({
      active_state_id: 'LedgerView',
      selected_container_id: null,
      draft: null,
      updated_at: new Date().toISOString(),
    }),
  }, 'return=minimal');
  return getBerthState(sessionId);
}

export async function appendCrewEvent(event: Omit<CrewEvent, 'id' | 'createdAt'>): Promise<CrewEvent> {
  const full: CrewEvent = { ...event, id: randomUUID(), createdAt: new Date().toISOString() };
  await request('crew_events', {
    method: 'POST',
    body: JSON.stringify([{
      id: full.id,
      run_id: full.runId,
      kind: full.kind,
      message: full.message,
      created_at: full.createdAt,
    }]),
  }, 'return=minimal');
  return full;
}

export async function listCrewEvents(limit = 50): Promise<CrewEvent[]> {
  const rows = await request<Array<Record<string, string>>>(
    `crew_events?select=*&order=created_at.desc&limit=${limit}`,
  );
  return rows.map((row) => ({
    id: row.id,
    runId: row.run_id,
    kind: row.kind as CrewEvent['kind'],
    message: row.message,
    createdAt: row.created_at,
  }));
}

function rowToJob(row: Record<string, unknown>): CompileJob {
  return {
    id: String(row.id),
    targetUrl: String(row.target_url),
    stage: String(row.stage) as CompileStage,
    runId: row.run_id ? String(row.run_id) : undefined,
    error: row.error ? String(row.error) : undefined,
    cancelled: row.cancelled === true || row.cancelled === 'true' || Number(row.cancelled ?? 0) === 1,
    attempts: Number(row.attempts ?? 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at ?? row.created_at),
  };
}

export async function saveCompileJob(job: CompileJob): Promise<CompileJob> {
  await request('compile_jobs?on_conflict=id', {
    method: 'POST',
    body: JSON.stringify([{
      id: job.id,
      target_url: job.targetUrl,
      stage: job.stage,
      run_id: job.runId ?? null,
      error: job.error ?? null,
      cancelled: job.cancelled,
      attempts: job.attempts,
      created_at: job.createdAt,
      updated_at: job.updatedAt,
    }]),
  }, 'resolution=merge-duplicates,return=minimal');
  return job;
}

export async function getCompileJob(id: string): Promise<CompileJob | null> {
  const rows = await request<Array<Record<string, unknown>>>(
    `compile_jobs?id=eq.${encodeURIComponent(id)}&select=*&limit=1`,
  );
  return rows[0] ? rowToJob(rows[0]) : null;
}

export async function updateCompileJob(id: string, patch: CompileJobPatch): Promise<CompileJob | null> {
  const existing = await getCompileJob(id);
  if (!existing) return null;
  const merged: CompileJob = { ...existing, ...patch, id, updatedAt: new Date().toISOString() };
  return saveCompileJob(merged);
}

export async function listCompileJobs(limit = 50): Promise<CompileJob[]> {
  const rows = await request<Array<Record<string, unknown>>>(
    `compile_jobs?select=*&order=created_at.desc&limit=${limit}`,
  );
  return rows.map(rowToJob);
}

export async function pruneCompileJobs(keep = 50): Promise<number> {
  const rows = await request<Array<{ id: string }>>(
    `compile_jobs?select=id&order=created_at.desc&offset=${keep}`,
  );
  if (rows.length === 0) return 0;
  const ids = rows.map((row) => row.id).join(',');
  await request(`compile_jobs?id=in.(${encodeURIComponent(ids)})`, { method: 'DELETE' }, 'return=minimal');
  return rows.length;
}

export async function resetBerthSessionState(sessionId: string): Promise<BerthState> {
  await request(`berth_sessions?session_id=eq.${encodeURIComponent(sessionId)}`, {
    method: 'PATCH',
    body: JSON.stringify({
      active_state_id: 'LedgerView',
      selected_container_id: null,
      draft: null,
      updated_at: new Date().toISOString(),
    }),
  }, 'return=minimal');
  return getBerthState(sessionId);
}
