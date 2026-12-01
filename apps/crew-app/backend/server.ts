import { getStats, listRuns, appendCrewEvent } from '@marrow/core';

export interface DriftReport {
  checkedAt: string;
  runs: number;
  guardedActions: number;
  alerts: number;
}

export async function driftCheck(): Promise<DriftReport> {
  const runs = await listRuns();
  const stats = await getStats();
  let alerts = 0;
  for (const run of runs) {
    if (run.guardedCount > 0) {
      await appendCrewEvent({
        runId: run.id,
        kind: 'guardrail_alert',
        message: `${run.guardedCount} guarded transition(s) require human approval`,
      });
      alerts += 1;
    }
  }
  return {
    checkedAt: new Date().toISOString(),
    runs: runs.length,
    guardedActions: stats.guardedActionsFlagged,
    alerts,
  };
}
