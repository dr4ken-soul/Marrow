import { useEffect, useState } from 'react';
import { useAppEvents, useNavBadge } from '@kirocrew/app-sdk';
import { PageHeader, StatCard, Card, CardTitle, Badge, Btn, EmptyState } from '@kirocrew/app-sdk/ui';

interface RunSummary {
  id: string;
  targetName: string;
  status: string;
  stateCount: number;
  transitionCount: number;
  guardedCount: number;
}

const MARROW_API_URL = 'https://marrow-iota.vercel.app';

export default function App() {
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState(0);
  const [lastEvent, setLastEvent] = useState('');
  const [error, setError] = useState('');
  useNavBadge(pendingApprovals);

  useAppEvents('guardrail_alert', () => {
    setPendingApprovals((count) => count + 1);
    setLastEvent('Guardrail approval required');
  });
  useAppEvents('notification', () => {
    setLastEvent('Marrow drift check complete');
  });

  const load = async () => {
    try {
      const response = await fetch(`${MARROW_API_URL}/api/runs`);
      if (!response.ok) throw new Error(`Marrow returned ${response.status}`);
      const data = await response.json() as { runs: RunSummary[] };
      setRuns(data.runs ?? []);
      setError('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load compiled runs');
    }
  };

  useEffect(() => { void load(); }, []);

  const approvals = runs.reduce((sum, run) => sum + run.guardedCount, 0);

  return (
    <Card>
      <PageHeader title="Marrow Watcher" subtitle="Compiled targets and Guardrail alerts" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        <StatCard label="Targets" value={runs.length} />
        <StatCard label="Guarded actions" value={approvals} />
        <StatCard label="Pending approvals" value={pendingApprovals} />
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
      {lastEvent ? <p role="status">{lastEvent}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
      <Btn onClick={() => void load()}>Refresh</Btn>
    </Card>
  );
}
