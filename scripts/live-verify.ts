import {
  createBerthSession,
  enrichSemantics,
  getBerthState,
  persistenceMode,
  resetBerthState,
  updateBerthState,
  type CompiledTool,
  type ScxmlState,
} from '@marrow/core';

const states: ScxmlState[] = [{
  id: 'LedgerView', label: 'Ledger View', routeUrl: '/specimen', isInitial: true, isFinal: false,
  ariaAnchors: [], earsRequirements: [], domStateHash: 'live', position: { x: 0, y: 0 },
}];
const tools: CompiledTool[] = [{
  name: 'release_hold', description: 'Release a held container', inputSchema: {},
  fromStateId: 'LedgerView', toStateId: 'LedgerView', requiresApproval: false,
  anchorId: 'open-release', locator: '[data-anchor-id="open-release"]',
}];

const enrichment = await enrichSemantics(states, tools);
if (enrichment.mode !== 'llm') throw new Error(`Groq enrichment did not run: ${enrichment.error ?? 'no key'}`);
if (enrichment.error) throw new Error(enrichment.error);
console.log(JSON.stringify({ check: 'groq', mode: enrichment.mode, model: process.env.GROQ_MODEL, passed: true }));

const session = await createBerthSession(`live-${Date.now()}`);
const initial = await getBerthState(session.sessionId);
if (initial.manifests.length === 0) throw new Error('No Berth manifests returned');
initial.activeStateId = 'ClearanceInspect';
await updateBerthState(initial);
const updated = await getBerthState(session.sessionId);
if (updated.activeStateId !== 'ClearanceInspect') throw new Error('Supabase update did not persist');
const reset = await resetBerthState(session.sessionId);
if (reset.activeStateId !== 'LedgerView') throw new Error('Supabase reset failed');
console.log(JSON.stringify({ check: 'supabase', persistence: persistenceMode(), manifests: initial.manifests.length, updatePersisted: true, resetPersisted: true, passed: true }));
