-- Marrow persistence schema for Supabase Postgres.
-- Run once in Supabase Dashboard -> SQL Editor before enabling SUPABASE_URL
-- and SUPABASE_SERVICE_ROLE_KEY in production.

create table if not exists public.runs (
  id text primary key,
  target_url text not null,
  target_name text not null,
  status text not null,
  payload jsonb not null,
  created_at timestamptz not null
);
create index if not exists idx_runs_created on public.runs (created_at desc);

create table if not exists public.berth_sessions (
  session_id text primary key,
  active_state_id text not null,
  selected_container_id text,
  draft jsonb,
  updated_at timestamptz not null
);

create table if not exists public.berth_manifests (
  session_id text not null,
  container_id text not null,
  payload jsonb not null,
  primary key (session_id, container_id)
);

create table if not exists public.berth_templates (
  container_id text primary key,
  payload jsonb not null
);

create table if not exists public.crew_events (
  id text primary key,
  run_id text not null,
  kind text not null,
  message text not null,
  created_at timestamptz not null
);
create index if not exists idx_crew_events_created on public.crew_events (created_at desc);

-- Compile job state survives serverless isolate recycling so GET /api/compile?jobId=
-- and DELETE /api/compile?jobId= keep working across requests.
create table if not exists public.compile_jobs (
  id text primary key,
  target_url text not null,
  stage text not null,
  run_id text,
  error text,
  cancelled boolean not null default false,
  attempts integer not null default 0,
  created_at timestamptz not null,
  updated_at timestamptz not null
);
create index if not exists idx_compile_jobs_created on public.compile_jobs (created_at desc);

-- Service role is required by the server and bypasses RLS. No public browser
-- credentials or anonymous read/write policies are created here.
alter table public.runs enable row level security;
alter table public.berth_sessions enable row level security;
alter table public.berth_manifests enable row level security;
alter table public.berth_templates enable row level security;
alter table public.crew_events enable row level security;
alter table public.compile_jobs enable row level security;

-- Explicit Data API privileges for the server-side secret key.
grant select, insert, update, delete on table
  public.runs,
  public.berth_sessions,
  public.berth_manifests,
  public.berth_templates,
  public.crew_events,
  public.compile_jobs
to service_role;
