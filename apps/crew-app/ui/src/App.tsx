import { useEffect, useState } from 'react';
import { useAppApi, useAppEvents, useNavBadge, useNotify } from '@kirocrew/app-sdk';
import { PageHeader, StatCard, Card, CardTitle, Badge, Btn, EmptyState } from '@kirocrew/app-sdk/ui';

interface DriftReport {
  runId: string;
  targetName: string;
  targetUrl: string;
  checkedAnchors: number;
  missingAnchors: string[];
  drifted: boolean;
  summary: string;
  checkedAt: string;
}

interface RunSummary {
  id: string;
  targetName: string;
  status: string;
  stateCount: number;
  transitionCount: number;
  guardedCount: number;
}

interface CrewEvent {
  id: string;
  runId: string;
  kind: 'notification' | 'guardrail_alert';
  message: string;
  createdAt: string;
}

const MARROW_API_URL = 'https://marrow-iota.vercel.app';

export default function App() {
  const api = useAppApi();
  const notify = useNotify();
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [events, setEvents] = useState<CrewEvent[]>([]);
  const [lastEvent, setLastEvent] = useState('');
  const [error, setError] = useState('');
  const [drift, setDrift] = useState<DriftReport[]>([]);
  const [driftCheckedAt, setDriftCheckedAt] = useState('');
  const [liveAlerts, setLiveAlerts] = useState<string[]>([]);

  // Number of guarded transitions that still need a human decision. Derived
  // from the persisted event log so the badge is correct even when the Crew
  // App was closed while an alert fired.
  const pendingApprovals = events.filter((event) => event.kind === 'guardrail_alert').length;
  useNavBadge(pendingApprovals);

  // The Crew runtime delivers events live through `useAppEvents`. That path is
  // best effort: the App is installed from a git URL and may not be running
  // when the alert fires. The handlers below therefore merge into the same
  // state the persisted log populates, so live and replayed events are
  // indistinguishable to the dashboard.
  useAppEvents('guardrail_alert', (event) => {
    const message =
      typeof event.payload === 'object' && event.payload !== null && 'message' in event.payload
        ? String((event.payload as { message?: unknown }).message ?? 'Guardrail approval required')
        : 'Guardrail approval required';
    setLiveAlerts((current) => [message, ...current].slice(0, 10));
    setLastEvent('Guardrail approval required');
    notify.notify(`Guardrail approval required: ${message}`);
  });
  useAppEvents('notification', () => {
    setLastEvent('Marrow drift check complete');
    notify.notify('Marrow drift check complete');
  });

  const load = async () => {
    try {
      const response = await fetch(`${MARROW_API_URL}/api/runs`);
      if (!response.ok) throw new Error(`Marrow returned ${response.status}`);
      const data = await response.json() as { runs: RunSummary[] };
      setRuns(data.runs ?? []);
      setError('');
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Could not load compiled runs';
      setError(message);
      notify.notify(`Could not load compiled runs: ${message}`);
    }
  };

  const loadEvents = async () => {
    try {
      const response = await fetch(`${MARROW_API_URL}/api/crew-events?limit=25`);
      if (!response.ok) throw new Error(`Marrow returned ${response.status}`);
      const data = await response.json() as { events: CrewEvent[] };
      setEvents(data.events ?? []);
      setError('');
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Could not load Crew events';
      setError(message);
      notify.notify(`Could not load Crew events: ${message}`);
    }
  };

  const runDriftCheck = async () => {
    try {
      // The Crew runtime exposes the app's own backend over `/api`. The drift
      // cron runs there, so the app asks the host first and only falls back to
      // the public Marrow endpoint when the host route is unavailable.
      let data: { reports: DriftReport[]; checkedAt: string } | undefined;
      try {
        data = await api.get<{ reports: DriftReport[]; checkedAt: string }>('/api/crons/marrow-drift-check');
      } catch {
        const response = await fetch(`${MARROW_API_URL}/api/drift`);
        if (!response.ok) throw new Error(`Marrow returned ${response.status}`);
        data = await response.json() as { reports: DriftReport[]; checkedAt: string };
      }
      setDrift(data.reports ?? []);
      setDriftCheckedAt(data.checkedAt);
      setError('');
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Could not run the drift check';
      setError(message);
      notify.notify(`Drift check failed: ${message}`);
    }
  };

  useEffect(() => { void load(); void runDriftCheck(); void loadEvents(); }, []);

  const approvals = runs.reduce((sum, run) => sum + run.guardedCount, 0);
  const drifted = drift.filter((report) => report.drifted).length;

  return (
    <Card>
      <PageHeader title="Marrow Watcher" subtitle="Compiled targets and Guardrail alerts" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
        <StatCard label="Targets" value={runs.length} />
        <StatCard label="Guarded actions" value={approvals} />
        <StatCard label="Pending approvals" value={pendingApprovals} />
        <StatCard label="Drifted targets" value={drifted} />
      </div>
      <CardTitle>Compiled targets</CardTitle>
      {runs.length === 0 ? (
        <EmptyState title="No compiled runs" hint="Compile a target in the Marrow workbench" />
      ) : (
        <ul>
          {runs.map((run) => (
            <li key={run.id} style={{ display: 'flex', justifyContent: 'space-between', padding: 8 }}>
              <span>{run.targetName}</span>
              <Badge tone={run.status === 'ready' ? 'success' : 'warning'}>{run.status}</Badge>
            </li>
          ))}
        </ul>
      )}
      <CardTitle>DOM drift check</CardTitle>
      {drift.length === 0 ? (
        <EmptyState title="No drift report yet" hint="Run a drift check to compare compiled anchors with the live target" />
      ) : (
        <ul>
          {drift.map((report) => (
            <li key={report.runId} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: 8 }}>
              <span>{report.targetName} · {report.missingAnchors.length} missing</span>
              <Badge tone={report.drifted ? 'warning' : 'success'}>{report.drifted ? 'DRIFT' : 'STABLE'}</Badge>
            </li>
          ))}
        </ul>
      )}
      {driftCheckedAt ? <p role="status">Last drift check {driftCheckedAt}</p> : null}
      <CardTitle>Crew events</CardTitle>
      {events.length === 0 && liveAlerts.length === 0 ? (
        <EmptyState title="No Crew events" hint="Guardrail traps and drift alerts appear here" />
      ) : (
        <ul>
          {liveAlerts.map((message, index) => (
            <li key={`live-${index}`} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: 8 }}>
              <span>{message}</span>
              <Badge tone="warning">GUARDRAIL</Badge>
            </li>
          ))}
          {events.map((event) => (
            <li key={event.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: 8 }}>
              <span>{event.message}</span>
              <Badge tone={event.kind === 'guardrail_alert' ? 'warning' : 'success'}>
                {event.kind === 'guardrail_alert' ? 'GUARDRAIL' : 'NOTICE'}
              </Badge>
            </li>
          ))}
        </ul>
      )}
      {lastEvent ? <p role="status">{lastEvent}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
      <Btn onClick={() => void load()}>Refresh</Btn>
      <Btn onClick={() => void runDriftCheck()}>Run drift check</Btn>
      <Btn onClick={() => void loadEvents()}>Refresh events</Btn>
    </Card>
  );
}
