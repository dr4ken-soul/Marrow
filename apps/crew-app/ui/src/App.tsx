import { useEffect, useState } from 'react';
import { useAppApi, useAppEvents, useNavBadge, useNotify } from '@kirocrew/app-sdk';
import { PageHeader, StatCard, Card, CardTitle, Badge, EmptyState, Btn } from '@kirocrew/app-sdk/ui';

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

/**
 * Every route below is served by this app's own backend process, which the
 * Crew gateway proxies under the app's namespace. The page therefore reads
 * real telemetry from a running Marrow deployment instead of calling a
 * public origin itself, and the host's permission fence covers the calls.
 */
const APP_API = '/apps/marrow-watcher/api';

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

  // Guardrail traps that still need a human decision. Derived from the
  // persisted event log, so the badge is right even when the app was closed
  // while an alert fired.
  const pendingApprovals = events.filter((event) => event.kind === 'guardrail_alert').length;
  const setNavBadge = useNavBadge();
  setNavBadge(pendingApprovals);

  // The Crew runtime delivers host events live. Guardrail findings that
  // Marrow recorded while this page was closed arrive through the persisted
  // feed below, so live and replayed alerts are indistinguishable here.
  useAppEvents('notification', () => {
    setLastEvent('Marrow drift check complete');
    notify('Marrow drift check complete');
  });

  const load = async () => {
    try {
      const data = await api.get<{ runs: RunSummary[] }>(`${APP_API}/runs`);
      setRuns(data.runs ?? []);
      setError('');
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Could not load compiled runs';
      setError(message);
      notify(`Could not load compiled runs: ${message}`);
    }
  };

  const loadEvents = async () => {
    try {
      const data = await api.get<{ events: CrewEvent[] }>(`${APP_API}/crew-events?limit=25`);
      setEvents(data.events ?? []);
      setError('');
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Could not load Crew events';
      setError(message);
      notify(`Could not load Crew events: ${message}`);
    }
  };

  const runDriftCheck = async () => {
    try {
      const data = await api.get<{ reports: DriftReport[]; checkedAt: string }>(
        `${APP_API}/crons/marrow-drift-check`,
      );
      setDrift(data.reports ?? []);
      setDriftCheckedAt(data.checkedAt);
      const drifted = (data.reports ?? []).filter((report) => report.drifted);
      if (drifted.length > 0) {
        const message = drifted
          .map((report) => `${report.targetName}: ${report.missingAnchors.join(', ') || report.summary}`)
          .join(' | ');
        setLiveAlerts((current) => [message, ...current].slice(0, 10));
        setLastEvent(`UI drift detected in ${drifted.length} target(s)`);
        notify(`UI drift detected: ${message}`);
      } else {
        setLastEvent('No UI drift detected');
      }
      setError('');
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Could not run the drift check';
      setError(message);
      notify(`Drift check failed: ${message}`);
    }
  };

  useEffect(() => {
    void load();
    void loadEvents();
    void runDriftCheck();
  }, []);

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
              <Badge tone="warning">DRIFT</Badge>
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
