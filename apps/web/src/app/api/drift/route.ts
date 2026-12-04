import { NextResponse } from 'next/server';
import { checkDriftForRuns, getRun, listRuns } from '@marrow/core';
import { corsPreflight, withCors } from '@/lib/cors';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

export async function OPTIONS() {
  return corsPreflight();
}

/**
 * Drift report for the recently compiled runs.
 *
 * The Kiro Crew App renders this as its drift panel, so the route is readable
 * from the Crew origin. Only public run metadata and anchor drift counts are
 * returned.
 */
export async function GET() {
  const summaries = await listRuns(10);
  const runs = [];
  for (const summary of summaries) {
    const run = await getRun(summary.id);
    if (run) runs.push(run);
  }
  const driftReports = await checkDriftForRuns(runs);
  const reports = [];
  for (const report of driftReports) {
    const run = runs.find((item) => item.id === report.runId);
    if (!run) continue;
    reports.push({
      runId: run.id,
      targetUrl: run.targetUrl,
      targetName: run.targetName,
      checkedAnchors: report.checkedAnchors,
      missingAnchors: report.missingAnchors.map((anchor) => anchor.name),
      drifted: report.drifted,
      summary: report.summary,
      checkedAt: report.checkedAt,
    });
  }
  return NextResponse.json(
    {
      checkedAt: new Date().toISOString(),
      runs: reports.length,
      driftedRuns: reports.filter((report) => report.drifted).length,
      reports,
    },
    { headers: withCors() },
  );
}
