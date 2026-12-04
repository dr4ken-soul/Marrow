import { appendCrewEvent, checkDriftForRuns, getStats, getRun, listRuns } from '@marrow/core';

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

  const compiled = [];
  for (const summary of runs) {
    const run = await getRun(summary.id);
    if (run) compiled.push(run);
  }

  const reports = await checkDriftForRuns(compiled);
  for (const report of reports) {
    if (report.drifted) {
      driftedRuns += 1;
      alerts += 1;
      const missing = report.missingAnchors.map((anchor) => `${anchor.role} "${anchor.name}"`).join(', ');
      await appendCrewEvent({
        runId: report.runId,
        kind: 'notification',
        message: `UI drift detected: ${report.summary}. Missing selectors: ${missing}`,
      });
    }
    details.push({
      runId: report.runId,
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
