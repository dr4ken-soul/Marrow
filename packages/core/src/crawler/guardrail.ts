import type { BerthManifest } from '../types/index.ts';

const DESTRUCTIVE_PATTERNS: RegExp[] = [
  /\bvoid\b/i,
  /\bdelete\b/i,
  /\bremove\b/i,
  /\brevoke\b/i,
  /\bpurge\b/i,
  /\bdestroy\b/i,
  /\bpay\b|\bpayment\b/i,
  /\btransfer\b/i,
  /\bcancel order\b/i,
  /\bsubmit payment\b/i,
];

export interface GuardrailVerdict {
  isDestructive: boolean;
  guardReason?: string;
}

export function classifyDestructive(label: string, extras: string[] = []): GuardrailVerdict {
  const haystack = [label, ...extras].filter(Boolean).join(' ').replace(/[_]/g, ' ');
  for (const pattern of DESTRUCTIVE_PATTERNS) {
    if (pattern.test(haystack)) {
      return { isDestructive: true, guardReason: `Destructive intent matched: ${pattern.source}` };
    }
  }
  return { isDestructive: false };
}

export function requiresApprovalForTool(name: string): boolean {
  return classifyDestructive(name).isDestructive;
}

export const BERTH_BASELINE: BerthManifest[] = [
  { containerId: 'MRDW4821930', vessel: 'Aster Mariner', status: 'Pending', weightTons: 18.4, billOfLading: 'BL-2026-00418', inspectionFlags: ['Seal unverified'] },
  { containerId: 'GLNX7014458', vessel: 'Cordoba Trader', status: 'Hold', weightTons: 24.1, billOfLading: 'BL-2026-00419', inspectionFlags: ['Manifest mismatch', 'Customs hold'] },
  { containerId: 'SHIP3398871', vessel: 'Northern Light', status: 'Cleared', weightTons: 9.7, billOfLading: 'BL-2026-00420', inspectionFlags: [] },
  { containerId: 'BRTH1100236', vessel: 'Aster Mariner', status: 'Hold', weightTons: 31.2, billOfLading: 'BL-2026-00421', inspectionFlags: ['Weight discrepancy'] },
];
