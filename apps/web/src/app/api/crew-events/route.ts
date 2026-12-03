import { NextResponse, type NextRequest } from 'next/server';
import { listCrewEvents } from '@marrow/core';
import { corsPreflight, withCors } from '@/lib/cors';

export const dynamic = 'force-dynamic';

/**
 * Crew event feed.
 *
 * The Kiro Crew App needs to learn about Guardrail alerts and drift
 * notifications raised by the Marrow backend. The Crew runtime delivers real
 * events through `useAppEvents`, but the Crew App is installed from a git URL
 * and may not be running when the alert fires, so the event log is also
 * persisted. This route exposes that log so the app can pick up anything it
 * missed while it was closed.
 *
 * The feed is public read-only telemetry: event kind, a human readable
 * message, the run id, and the timestamp. It carries no secrets and no berth
 * specimen state, so it is readable from the Crew App origin.
 */
export async function OPTIONS() {
  return corsPreflight();
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const limitParam = Number(params.get('limit') ?? '50');
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(Math.trunc(limitParam), 1), 200) : 50;
  const runId = params.get('runId');

  const events = (await listCrewEvents(limit)).filter((event) => {
    if (!runId) return true;
    return event.runId === runId;
  });

  return NextResponse.json(
    {
      checkedAt: new Date().toISOString(),
      count: events.length,
      events: events.map((event) => ({
        id: event.id,
        runId: event.runId,
        kind: event.kind,
        message: event.message,
        createdAt: event.createdAt,
      })),
    },
    { headers: withCors() },
  );
}
