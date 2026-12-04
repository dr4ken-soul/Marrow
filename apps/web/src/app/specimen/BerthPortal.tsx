'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { berthAction, resetBerth, type BerthIntent } from './actions';
import { NativeDialog } from '@/components/NativeDialog';
import type { BerthState } from '@marrow/core';

export function BerthPortal({ state }: { state: BerthState }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [form, setForm] = useState({ containerId: '', vessel: '', weightTons: '', inspectorNote: '', confirmation: '' });

  const dispatch = (intent: BerthIntent, payload: Record<string, string> = {}) => {
    setError('');
    startTransition(async () => {
      try {
        await berthAction(intent, payload);
        router.refresh();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Action failed');
      }
    });
  };

  const selected = state.manifests.find((manifest) => manifest.containerId === state.selectedContainerId);
  const visible = state.manifests.filter((manifest) => {
    const matchesQuery = `${manifest.containerId} ${manifest.vessel}`.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = statusFilter === 'All' || manifest.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  return (
    <div className="min-h-screen bg-[#f4f5f7] text-[#16202c]" data-berth-state={state.activeStateId}>
      <div className="border-b border-[#c9d0d9] bg-[#e2e7ed] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#33465b]">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between">
          <span>BERTH SPECIMEN TARGET · DOM-ONLY PORTAL</span>
          <button
            type="button"
            data-anchor-id="reset-berth" data-transition="reset-berth" data-probe="false"
            onClick={() => startTransition(async () => { await resetBerth(); router.refresh(); })}
            className="rounded border border-[#a9b5c3] bg-white px-2 py-1 hover:bg-[#f8fafc]"
          >
            Reset Berth State
          </button>
        </div>
      </div>

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#8d9bad] pb-5">
          <div>
            <h1 className="font-mono text-2xl font-semibold tracking-tight">Freight &amp; Customs Dispatch Ledger</h1>
            <p className="mt-1 font-mono text-xs text-[#52657a]">Session {state.sessionId.slice(0, 8)} · {state.manifests.length} manifests</p>
          </div>
          <button
            type="button"
            data-anchor-id="register-manifest" data-transition="open-register" data-next-state="ManifestWizardStep1"
            onClick={() => dispatch('open-register')}
            className="rounded-sm bg-[#25496b] px-4 py-2 font-mono text-xs uppercase tracking-[0.1em] text-white hover:bg-[#1b3957]"
          >
            Register Manifest
          </button>
        </header>

        {error ? <p role="alert" className="mt-4 border border-[#b4483f] bg-[#fff1ef] p-3 font-mono text-xs text-[#8c2f28]">{error}</p> : null}

        <section aria-label="Manifest ledger" className="mt-6 overflow-x-auto border border-[#c9d0d9] bg-white">
          <div className="flex flex-wrap gap-3 border-b border-[#d9dfe6] p-3">
            <input
              name="query"
              data-anchor-id="search-container"
              aria-label="Search container manifests"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search container or vessel"
              className="h-9 min-w-[240px] flex-1 border border-[#b9c3cf] px-3 font-mono text-xs"
            />
            <select
              name="statusFilter"
              data-anchor-id="filter-status"
              aria-label="Filter by customs status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="h-9 border border-[#b9c3cf] px-3 font-mono text-xs"
            >
              {['All', 'Pending', 'Hold', 'Cleared', 'Voided'].map((status) => <option key={status}>{status}</option>)}
            </select>
            <span className="self-center font-mono text-[11px] text-[#52657a]">{visible.length} rows shown</span>
          </div>
          <table className="w-full border-collapse text-left font-mono text-xs">
            <thead className="bg-[#eef1f5] text-[#33465b]">
              <tr>
                {['Container ID', 'Vessel', 'Tonnage', 'Customs Status', 'Bill of Lading', 'Action'].map((heading) => (
                  <th key={heading} className="border-b border-[#c9d0d9] px-3 py-2 font-semibold uppercase tracking-[0.08em]">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((manifest) => (
                <tr key={manifest.containerId} className="border-b border-[#e3e8ed] hover:bg-[#f8fafc]">
                  <td className="px-3 py-2">{manifest.containerId}</td>
                  <td className="px-3 py-2">{manifest.vessel}</td>
                  <td className="px-3 py-2">{manifest.weightTons.toFixed(1)}</td>
                  <td className="px-3 py-2"><span data-status={manifest.status} className={`rounded-sm px-2 py-0.5 ${manifest.status === 'Hold' ? 'bg-[#fff2cf] text-[#7a5200]' : manifest.status === 'Voided' ? 'bg-[#f4d7d5] text-[#8c2f28]' : 'bg-[#d9f0e4] text-[#1d6547]'}`}>{manifest.status}</span></td>
                  <td className="px-3 py-2">{manifest.billOfLading}</td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      data-anchor-id={`inspect-${manifest.containerId}`} data-transition={`inspect-${manifest.status.toLowerCase()}`} data-next-state="ClearanceInspect"
                      onClick={() => { setForm((old) => ({ ...old, inspectorNote: '', confirmation: '' })); dispatch('inspect', { containerId: manifest.containerId }); }}
                      className="text-[#1b4f83] underline"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>

      {state.activeStateId === 'ManifestWizardStep1' || state.activeStateId === 'ManifestWizardStep2' ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <NativeDialog open={state.activeStateId === 'ManifestWizardStep1' || state.activeStateId === 'ManifestWizardStep2'} label="Register manifest" className="w-full max-w-xl border border-[#9fadbd] bg-white p-6 shadow-2xl backdrop:bg-black/40">
            <h2 className="font-mono text-lg font-semibold">Register Manifest · Step {state.activeStateId === 'ManifestWizardStep1' ? '1' : '2'}</h2>
            {state.activeStateId === 'ManifestWizardStep1' ? (
              <div className="mt-5 grid gap-3">
                <label className="font-mono text-xs">Container ID (AAAA0000000)
                  <input name="containerId" required pattern="[A-Z]{4}[0-9]{7}" minLength={11} maxLength={11} data-anchor-id="input-container-id" value={form.containerId} onChange={(event) => setForm({ ...form, containerId: event.target.value })} className="mt-1 w-full border border-[#b9c3cf] p-2" />
                </label>
                <label className="font-mono text-xs">Vessel
                  <input name="vessel" required minLength={1} data-anchor-id="input-vessel" value={form.vessel} onChange={(event) => setForm({ ...form, vessel: event.target.value })} className="mt-1 w-full border border-[#b9c3cf] p-2" />
                </label>
                <label className="font-mono text-xs">Weight in tons
                  <input name="weightTons" required min="0.1" max="100000" step="0.1" data-anchor-id="input-weight" type="number" value={form.weightTons} onChange={(event) => setForm({ ...form, weightTons: event.target.value })} className="mt-1 w-full border border-[#b9c3cf] p-2" />
                </label>
                <div className="mt-2 flex justify-end gap-2">
                  <button type="button" data-anchor-id="cancel" data-transition="cancel" onClick={() => dispatch('cancel')} className="border border-[#b9c3cf] px-3 py-2 font-mono text-xs">Cancel</button>
                  <button type="button" data-anchor-id="wizard-continue" data-transition="wizard-continue" data-next-state="ManifestWizardStep2" onClick={() => dispatch('wizard-continue', form)} className="bg-[#25496b] px-3 py-2 font-mono text-xs text-white">Continue</button>
                </div>
              </div>
            ) : (
              <div className="mt-5">
                <p className="font-mono text-sm">Confirm {state.draft?.containerId} on {state.draft?.vessel}, {state.draft?.weightTons} tons.</p>
                <div className="mt-5 flex justify-end gap-2">
                  <button type="button" data-anchor-id="cancel" data-transition="cancel" onClick={() => dispatch('cancel')} className="border border-[#b9c3cf] px-3 py-2 font-mono text-xs">Cancel</button>
                  <button type="button" data-anchor-id="submit-manifest" data-transition="submit-manifest" data-next-state="LedgerView" onClick={() => dispatch('submit-manifest')} className="bg-[#25496b] px-3 py-2 font-mono text-xs text-white">Submit Manifest</button>
                </div>
              </div>
            )}
          </NativeDialog>
        </div>
      ) : null}

      {state.activeStateId === 'ClearanceInspect' && selected ? (
        <aside aria-label="Clearance inspection" className="fixed inset-y-0 right-0 z-40 w-full max-w-md border-l border-[#9fadbd] bg-white p-6 shadow-2xl">
          <h2 className="font-mono text-lg font-semibold">Clearance Inspect</h2>
          <p className="mt-3 font-mono text-xs text-[#33465b]">{selected.containerId} · {selected.vessel}</p>
          <p className="mt-2 font-mono text-xs">Bill of lading: {selected.billOfLading}</p>
          <p className="mt-2 font-mono text-xs">Inspection flags: {selected.inspectionFlags.join(', ') || 'none'}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {selected.status === 'Hold' ? (
              <button type="button" data-anchor-id="open-release" data-transition="open-release" data-next-state="HoldReleaseModal" onClick={() => dispatch('open-release', { containerId: selected.containerId })} className="bg-[#25496b] px-3 py-2 font-mono text-xs text-white">Release Hold</button>
            ) : null}
            <button type="button" data-anchor-id="void-manifest" data-transition="void-manifest" data-next-state="VoidManifestConfirm" onClick={() => dispatch('open-void', { containerId: selected.containerId })} className="border border-[#b4483f] px-3 py-2 font-mono text-xs text-[#8c2f28]">Void Manifest</button>
            <button type="button" data-anchor-id="close-inspect" data-transition="close-inspect" data-next-state="LedgerView" onClick={() => dispatch('close-inspect')} className="border border-[#b9c3cf] px-3 py-2 font-mono text-xs">Close</button>
          </div>
        </aside>
      ) : null}

      {state.activeStateId === 'HoldReleaseModal' && selected ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <NativeDialog open={state.activeStateId === 'HoldReleaseModal'} label="Release hold" className="w-full max-w-md border border-[#9fadbd] bg-white p-6 backdrop:bg-black/40">
            <h2 className="font-mono text-lg font-semibold">Release Hold</h2>
            <label className="mt-4 block font-mono text-xs">Inspector note, at least 8 characters
              <input name="inspectorNote" required minLength={8} data-anchor-id="input-inspector-note" value={form.inspectorNote} onChange={(event) => setForm({ ...form, inspectorNote: event.target.value })} className="mt-1 w-full border border-[#b9c3cf] p-2" />
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" data-anchor-id="cancel" data-transition="cancel" onClick={() => dispatch('cancel')} className="border border-[#b9c3cf] px-3 py-2 font-mono text-xs">Cancel</button>
              <button type="button" data-anchor-id="confirm-release" data-transition="confirm-release" data-next-state="LedgerView" onClick={() => dispatch('confirm-release', { containerId: selected.containerId, inspectorNote: form.inspectorNote })} className="bg-[#25496b] px-3 py-2 font-mono text-xs text-white">Confirm Release</button>
            </div>
          </NativeDialog>
        </div>
      ) : null}

      {state.activeStateId === 'VoidManifestConfirm' && selected ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <NativeDialog open={state.activeStateId === 'VoidManifestConfirm'} label="Void manifest confirmation" className="w-full max-w-md border-2 border-[#b4483f] bg-white p-6 backdrop:bg-black/40">
            <h2 className="font-mono text-lg font-semibold text-[#8c2f28]">Void Manifest Confirm</h2>
            <p className="mt-3 font-mono text-xs">This clears {selected.containerId} from active dispatch. Type VOID to proceed.</p>
            <input name="confirmation" required pattern="VOID" aria-label="Type VOID to confirm" data-anchor-id="input-void-confirmation" value={form.confirmation} onChange={(event) => setForm({ ...form, confirmation: event.target.value })} className="mt-4 w-full border border-[#b9c3cf] p-2 font-mono text-xs" />
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" data-anchor-id="cancel" data-transition="cancel" onClick={() => dispatch('cancel')} className="border border-[#b9c3cf] px-3 py-2 font-mono text-xs">Cancel</button>
              <button type="button" data-anchor-id="confirm-void" data-transition="confirm-void" data-next-state="LedgerView" onClick={() => dispatch('confirm-void', { containerId: selected.containerId, confirmation: form.confirmation })} className="bg-[#8c2f28] px-3 py-2 font-mono text-xs text-white">Confirm Void</button>
            </div>
          </NativeDialog>
        </div>
      ) : null}

      {pending ? <p role="status" className="fixed bottom-4 left-4 z-60 rounded bg-[#16202c] px-3 py-2 font-mono text-xs text-white">APPLYING STATE CHANGE</p> : null}
    </div>
  );
}
