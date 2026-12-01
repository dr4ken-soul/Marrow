'use server';

import { cookies } from 'next/headers';
import { randomUUID } from 'node:crypto';
import {
  createBerthSession,
  getBerthState,
  resetBerthState,
  updateBerthState,
  type BerthState,
} from '@marrow/core';

const COOKIE_NAME = 'berth_session';

async function sessionId(): Promise<string> {
  const store = await cookies();
  const existing = store.get(COOKIE_NAME)?.value;
  if (existing) return existing;
  const id = randomUUID();
  store.set({ name: COOKIE_NAME, value: id, httpOnly: true, sameSite: 'lax', path: '/' });
  return id;
}

export async function getSessionState(): Promise<BerthState | null> {
  const store = await cookies();
  const id = store.get(COOKIE_NAME)?.value;
  return id ? await getBerthState(id) : null;
}

export async function ensureSessionAction(): Promise<void> {
  await sessionId();
}

export async function resetBerth(): Promise<BerthState> {
  return resetBerthState(await sessionId());
}

export type BerthIntent =
  | 'open-register'
  | 'wizard-continue'
  | 'submit-manifest'
  | 'inspect'
  | 'close-inspect'
  | 'open-release'
  | 'confirm-release'
  | 'open-void'
  | 'confirm-void'
  | 'cancel';

export async function berthAction(intent: BerthIntent, payload: Record<string, string> = {}): Promise<BerthState> {
  const state = await getBerthState(await sessionId());
  const selected = state.manifests.find((manifest) => manifest.containerId === payload.containerId);

  switch (intent) {
    case 'open-register':
      state.activeStateId = 'ManifestWizardStep1';
      state.draft = { containerId: '', vessel: '', weightTons: 0 };
      break;
    case 'wizard-continue': {
      const containerId = payload.containerId?.trim().toUpperCase() ?? '';
      const vessel = payload.vessel?.trim() ?? '';
      const weight = Number(payload.weightTons);
      if (!/^[A-Z]{4}[0-9]{7}$/.test(containerId)) throw new Error('Container ID must match AAAA0000000');
      if (!vessel) throw new Error('Vessel is required');
      if (!Number.isFinite(weight) || weight <= 0) throw new Error('Weight must be greater than zero');
      if (state.manifests.some((manifest) => manifest.containerId === containerId)) throw new Error('Container already registered');
      state.draft = { containerId, vessel, weightTons: weight };
      state.activeStateId = 'ManifestWizardStep2';
      break;
    }
    case 'submit-manifest': {
      if (!state.draft?.containerId) throw new Error('Draft is incomplete');
      state.manifests.push({
        containerId: state.draft.containerId,
        vessel: state.draft.vessel,
        status: 'Pending',
        weightTons: state.draft.weightTons,
        billOfLading: `BL-2026-${String(420 + state.manifests.length).padStart(5, '0')}`,
        inspectionFlags: ['Seal unverified'],
      });
      state.draft = undefined;
      state.activeStateId = 'LedgerView';
      break;
    }
    case 'inspect':
      state.selectedContainerId = payload.containerId ?? state.selectedContainerId;
      state.activeStateId = 'ClearanceInspect';
      break;
    case 'close-inspect':
      state.activeStateId = 'LedgerView';
      break;
    case 'open-release':
      if (selected?.status !== 'Hold') throw new Error('Only held containers can be released');
      state.activeStateId = 'HoldReleaseModal';
      break;
    case 'confirm-release': {
      const note = payload.inspectorNote?.trim() ?? '';
      if (note.length < 8) throw new Error('Inspector note must be at least 8 characters');
      if (!selected) throw new Error('No container selected');
      selected.status = 'Cleared';
      selected.inspectorNote = note;
      selected.inspectionFlags = [];
      state.activeStateId = 'LedgerView';
      break;
    }
    case 'open-void':
      state.activeStateId = 'VoidManifestConfirm';
      break;
    case 'confirm-void':
      if (payload.confirmation !== 'VOID') throw new Error('Type VOID to confirm');
      if (!selected) throw new Error('No container selected');
      selected.status = 'Voided';
      state.activeStateId = 'LedgerView';
      break;
    case 'cancel':
      state.activeStateId = state.selectedContainerId ? 'ClearanceInspect' : 'LedgerView';
      break;
  }

  return updateBerthState(state);
}
