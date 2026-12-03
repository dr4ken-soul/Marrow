import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { BERTH_BASELINE, classifyDestructive } from '../crawler/guardrail.ts';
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

function findRootDir(): string {
  if (process.env.MARROW_ROOT) return resolve(process.env.MARROW_ROOT);
  let current = process.cwd();
  for (let depth = 0; depth < 6; depth += 1) {
    const manifest = resolve(current, 'package.json');
    if (existsSync(manifest)) {
      try {
        const pkg = JSON.parse(readFileSync(manifest, 'utf8')) as { name?: string };
        if (pkg.name === 'marrow') return current;
      } catch {
        // Ignore malformed manifest and continue upward.
      }
    }
    const parent = dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return process.cwd();
}

const rootDir = findRootDir();
const dbPath = resolve(rootDir, process.env.MARROW_DB_PATH ?? './data/marrow.sqlite');

let database: DatabaseSync | undefined;

export function getDb(): DatabaseSync {
  if (!database) {
    mkdirSync(dirname(dbPath), { recursive: true });
    database = new DatabaseSync(dbPath);
    database.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;');
    initSchema(database);
  }
  return database;
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS runs (
      id TEXT PRIMARY KEY,
      target_url TEXT NOT NULL,
      target_name TEXT NOT NULL,
      status TEXT NOT NULL,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_runs_created ON runs(created_at DESC);

    CREATE TABLE IF NOT EXISTS berth_sessions (
      session_id TEXT PRIMARY KEY,
      active_state_id TEXT NOT NULL,
      selected_container_id TEXT,
      draft TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS berth_manifests (
      session_id TEXT NOT NULL,
      container_id TEXT NOT NULL,
      payload TEXT NOT NULL,
      PRIMARY KEY (session_id, container_id)
    );

    CREATE TABLE IF NOT EXISTS berth_templates (
      container_id TEXT PRIMARY KEY,
      payload TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS crew_events (
      id TEXT PRIMARY KEY,
      run_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS compile_jobs (
      id TEXT PRIMARY KEY,
      target_url TEXT NOT NULL,
      stage TEXT NOT NULL,
      run_id TEXT,
      error TEXT,
      cancelled INTEGER NOT NULL DEFAULT 0,
      attempts INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_compile_jobs_created ON compile_jobs(created_at DESC);
  `);

  const count = db.prepare('SELECT COUNT(*) AS n FROM berth_templates').get() as { n: number };
  if (count.n === 0) {
    const insert = db.prepare('INSERT INTO berth_templates (container_id, payload) VALUES (?, ?)');
    for (const manifest of BERTH_BASELINE) {
      insert.run(manifest.containerId, JSON.stringify(manifest));
    }
  }
}

function toSummary(row: Record<string, unknown>): CompiledRunSummary {
  const run = JSON.parse(String(row.payload)) as CompiledRun;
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

export function saveRun(run: CompiledRun): CompiledRun {
  getDb()
    .prepare(
      `INSERT INTO runs (id, target_url, target_name, status, payload, created_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET target_url = excluded.target_url,
         target_name = excluded.target_name, status = excluded.status,
         payload = excluded.payload, created_at = excluded.created_at`,
    )
    .run(run.id, run.targetUrl, run.targetName, run.status, JSON.stringify(run), run.createdAt);
  return run;
}

export function getRun(id: string): CompiledRun | null {
  const row = getDb().prepare('SELECT payload FROM runs WHERE id = ?').get(id) as
    | { payload: string }
    | undefined;
  return row ? (JSON.parse(row.payload) as CompiledRun) : null;
}

export function listRuns(limit = 50): CompiledRunSummary[] {
  const rows = getDb()
    .prepare('SELECT payload FROM runs ORDER BY created_at DESC LIMIT ?')
    .all(limit) as Array<{ payload: string }>;
  return rows.map((row) => toSummary({ payload: row.payload }));
}

export interface MarrowStats {
  targetsCompiled: number;
  scxmlTransitionsVerified: number;
  pbtCasesExecuted: number;
  guardedActionsFlagged: number;
}

export function getStats(): MarrowStats {
  const rows = getDb().prepare('SELECT payload FROM runs').all() as Array<{ payload: string }>;
  const runs = rows.map((row) => JSON.parse(row.payload) as CompiledRun);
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

function loadManifests(sessionId: string): BerthManifest[] {
  const rows = getDb()
    .prepare('SELECT payload FROM berth_manifests WHERE session_id = ? ORDER BY container_id')
    .all(sessionId) as Array<{ payload: string }>;
  if (rows.length === 0) {
    const templates = getDb().prepare('SELECT payload FROM berth_templates').all() as Array<{ payload: string }>;
    const insert = getDb().prepare('INSERT INTO berth_manifests (session_id, container_id, payload) VALUES (?, ?, ?)');
    for (const row of templates) {
      const manifest = JSON.parse(row.payload) as BerthManifest;
      insert.run(sessionId, manifest.containerId, JSON.stringify(manifest));
    }
    return templates.map((row) => JSON.parse(row.payload) as BerthManifest);
  }
  return rows.map((row) => JSON.parse(row.payload) as BerthManifest);
}

export function getBerthState(sessionId: string): BerthState {
  const row = getDb().prepare('SELECT * FROM berth_sessions WHERE session_id = ?').get(sessionId) as
    | Record<string, string | null>
    | undefined;
  if (!row) {
    return createBerthSession(sessionId);
  }
  return {
    sessionId,
    manifests: loadManifests(sessionId),
    activeStateId: row.active_state_id ?? 'LedgerView',
    selectedContainerId: row.selected_container_id ?? undefined,
    draft: row.draft ? (JSON.parse(row.draft) as BerthState['draft']) : undefined,
    updatedAt: row.updated_at ?? new Date().toISOString(),
  };
}

export function createBerthSession(sessionId: string = randomUUID()): BerthState {
  const now = new Date().toISOString();
  const db = getDb();
  db.prepare(
    `INSERT INTO berth_sessions (session_id, active_state_id, selected_container_id, draft, updated_at)
     VALUES (?, 'LedgerView', NULL, NULL, ?)
     ON CONFLICT(session_id) DO NOTHING`,
  ).run(sessionId, now);
  loadManifests(sessionId);
  return getBerthState(sessionId);
}

export function updateBerthState(state: BerthState): BerthState {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE berth_sessions SET active_state_id = ?, selected_container_id = ?, draft = ?, updated_at = ?
     WHERE session_id = ?`,
  ).run(
    state.activeStateId,
    state.selectedContainerId ?? null,
    state.draft ? JSON.stringify(state.draft) : null,
    now,
    state.sessionId,
  );
  const replace = db.prepare('DELETE FROM berth_manifests WHERE session_id = ?');
  replace.run(state.sessionId);
  const insert = db.prepare('INSERT INTO berth_manifests (session_id, container_id, payload) VALUES (?, ?, ?)');
  for (const manifest of state.manifests) {
    insert.run(state.sessionId, manifest.containerId, JSON.stringify(manifest));
  }
  return getBerthState(state.sessionId);
}

export function resetBerthState(sessionId: string): BerthState {
  const db = getDb();
  db.prepare('DELETE FROM berth_manifests WHERE session_id = ?').run(sessionId);
  db.prepare(
    `UPDATE berth_sessions SET active_state_id = 'LedgerView', selected_container_id = NULL,
      draft = NULL, updated_at = ? WHERE session_id = ?`,
  ).run(new Date().toISOString(), sessionId);
  return getBerthState(sessionId);
}

export function appendCrewEvent(event: Omit<CrewEvent, 'id' | 'createdAt'>): CrewEvent {
  const full: CrewEvent = { ...event, id: randomUUID(), createdAt: new Date().toISOString() };
  getDb()
    .prepare('INSERT INTO crew_events (id, run_id, kind, message, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(full.id, full.runId, full.kind, full.message, full.createdAt);
  return full;
}

export function listCrewEvents(limit = 50): CrewEvent[] {
  const rows = getDb()
    .prepare('SELECT id, run_id, kind, message, created_at FROM crew_events ORDER BY created_at DESC LIMIT ?')
    .all(limit) as Array<Record<string, string>>;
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
    cancelled: Number(row.cancelled ?? 0) === 1,
    attempts: Number(row.attempts ?? 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function saveCompileJob(job: CompileJob): CompileJob {
  getDb()
    .prepare(
      `INSERT INTO compile_jobs (id, target_url, stage, run_id, error, cancelled, attempts, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET target_url = excluded.target_url,
         stage = excluded.stage, run_id = excluded.run_id, error = excluded.error,
         cancelled = excluded.cancelled, attempts = excluded.attempts,
         created_at = excluded.created_at, updated_at = excluded.updated_at`,
    )
    .run(
      job.id,
      job.targetUrl,
      job.stage,
      job.runId ?? null,
      job.error ?? null,
      job.cancelled ? 1 : 0,
      job.attempts,
      job.createdAt,
      job.updatedAt,
    );
  return job;
}

export function getCompileJob(id: string): CompileJob | null {
  const row = getDb().prepare('SELECT * FROM compile_jobs WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? rowToJob(row) : null;
}

export function updateCompileJob(id: string, patch: CompileJobPatch): CompileJob | null {
  const existing = getCompileJob(id);
  if (!existing) return null;
  const merged: CompileJob = { ...existing, ...patch, id, updatedAt: new Date().toISOString() };
  return saveCompileJob(merged);
}

export function listCompileJobs(limit = 50): CompileJob[] {
  const rows = getDb()
    .prepare('SELECT * FROM compile_jobs ORDER BY created_at DESC LIMIT ?')
    .all(limit) as Array<Record<string, unknown>>;
  return rows.map(rowToJob);
}

export function pruneCompileJobs(keep = 50): number {
  const rows = getDb()
    .prepare('SELECT id FROM compile_jobs ORDER BY created_at DESC LIMIT -1 OFFSET ?')
    .all(keep) as Array<{ id: string }>;
  if (rows.length === 0) return 0;
  const remove = getDb().prepare('DELETE FROM compile_jobs WHERE id = ?');
  for (const row of rows) remove.run(row.id);
  return rows.length;
}

export { classifyDestructive };

export function resetBerthSessionState(sessionId: string): BerthState {
  getDb()
    .prepare(
      `UPDATE berth_sessions SET active_state_id = 'LedgerView', selected_container_id = NULL, draft = NULL, updated_at = ?
       WHERE session_id = ?`,
    )
    .run(new Date().toISOString(), sessionId);
  return getBerthState(sessionId);
}
