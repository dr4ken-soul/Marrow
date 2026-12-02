import { appendCrewEvent, checkDrift, getStats, getRun, listRuns } from '@marrow/core';

export interface DriftReport {
  checkedAt: string;
  runs: number;
  driftedRuns: number;
  guardedActions: number;
  alerts: number;
  details: Array<{ runId: string; drifted: boolean; summary: string; missing: string[] }>;
}

export async function driftCheck(): Promise<DriftReport> {
  const runs = await listRuns();
  const stats = await getStats();
  let driftedRuns = 0;
  let alerts = 0;
  const details: DriftReport['details'] = [];

  for (const summary of runs) {
    const run = await getRun(summary.id);
    if (!run) continue;
    const report = await checkDrift(run);
    if (report.drifted) {
      driftedRuns += 1;
      alerts += 1;
      await appendCrewEvent({
        runId: run.id,
        kind: 'guardrail_alert',
        message: `UI drift detected: ${report.summary}`,
      });
    }
    details.push({
      runId: run.id,
      drifted: report.drifted,
      summary: report.summary,
      missing: report.missingAnchors.map((anchor) => anchor.name),
    });
  }

  return {
    checkedAt: new Date().toISOString(),
    runs: runs.length,
    driftedRuns,
    guardedActions: stats.guardedActionsFlagged,
    alerts,
    details,
  };
}
