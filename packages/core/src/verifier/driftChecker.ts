import type { CompiledRun } from '../types/index.ts';

export interface DriftAnchor {
  id: string;
  name: string;
  role: string;
  present: boolean;
}

export interface DriftReport {
  checkedAt: string;
  runId: string;
  targetUrl: string;
  checkedAnchors: number;
  missingAnchors: DriftAnchor[];
  drifted: boolean;
  summary: string;
}

export async function checkDrift(run: CompiledRun): Promise<DriftReport> {
  const anchors = run.states.flatMap((state) => state.ariaAnchors);
  const unique = new Map<string, DriftAnchor>();
  for (const anchor of anchors) {
    if (!unique.has(anchor.id)) {
      unique.set(anchor.id, { id: anchor.id, name: anchor.name, role: anchor.role, present: false });
    }
  }

  let html = '';
  try {
    const response = await fetch(run.targetUrl, { headers: { accept: 'text/html' } });
    html = await response.text();
  } catch {
    html = '';
  }

  const missing: DriftAnchor[] = [];
  for (const anchor of unique.values()) {
    const dataLocator = anchor.id.startsWith('anchor-') ? null : `data-anchor-id="${anchor.id}"`;
    const present = dataLocator ? html.includes(dataLocator) : html.includes(anchor.name);
    anchor.present = present;
    if (!present) missing.push(anchor);
  }

  return {
    checkedAt: new Date().toISOString(),
    runId: run.id,
    targetUrl: run.targetUrl,
    checkedAnchors: unique.size,
    missingAnchors: missing,
    drifted: missing.length > 0,
    summary: missing.length === 0
      ? `All ${unique.size} compiled anchors are still present`
      : `${missing.length} of ${unique.size} compiled anchors are missing from the live target`,
  };
}
