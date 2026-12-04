'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Background,
  Controls,
  Handle,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { CompiledRun, CompiledRunSummary } from '@marrow/core';

type Tab = 'tools' | 'spec' | 'pbt' | 'runner';

interface GuardInfo {
  toolName: string;
  selector: string;
  transition: string;
  consequence: string;
  targetUrl?: string;
}

function StateNode({ data, selected }: NodeProps) {
  const payload = data as { label: string; role: string; guarded: boolean };
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`min-w-[172px] rounded-[var(--radius-md)] border px-3.5 py-2.5 ${selected ? 'border-[var(--accent-crimson)] bg-[var(--bg-elevated)] shadow-[0_0_0_1px_var(--accent-crimson)]' : hovered ? 'border-[rgba(242,239,233,0.18)] bg-[var(--bg-panel)]' : payload.guarded ? 'border-[var(--status-guard)] bg-[var(--bg-panel)]' : 'border-[var(--border-default)] bg-[var(--bg-panel)]'}`}
    >
      <Handle type="target" position={Position.Left} />
      <div className="font-mono text-xs text-[var(--text-primary)]">{payload.label}</div>
      <div className="mt-1 text-[11px] text-[var(--text-secondary)]">{payload.role}</div>
      {payload.guarded ? <div className="mt-1 font-mono text-[10px] text-[var(--status-guard)]">GUARDED</div> : null}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

const nodeTypes = { stateNode: StateNode };

const STAGE_COPY: Record<string, string> = {
  IDLE: 'IDLE',
  QUEUED: 'QUEUED',
  crawling: 'PLAYWRIGHT DISSECTING ARIA...',
  compiling: 'SYNTHESIZING SCXML & EARS...',
  fuzzing: 'RUNNING FAST-CHECK INVARIANTS (100 RUNS)...',
  READY: 'READY',
  ERROR: 'ERROR',
  CANCELLED: 'CANCELLED',
};

function stageLabel(status: string): React.ReactNode {
  const copy = STAGE_COPY[status] ?? status;
  const running = ['QUEUED', 'crawling', 'compiling', 'fuzzing'].includes(status);
  return running
    ? <span className="skeleton-shimmer inline-block rounded px-2 py-1 text-[var(--text-secondary)]">{copy}</span>
    : copy;
}

function GraphToolbar({ ids, selectedStateId, onSelect }: {
  ids: string[];
  selectedStateId: string;
  onSelect: (id: string) => void;
}) {
  const flow = useReactFlow();
  const step = (delta: number) => {
    const index = ids.indexOf(selectedStateId);
    if (ids.length) onSelect(ids[(index + delta + ids.length) % ids.length] ?? '');
  };
  return (
    <div className="z-20 flex flex-wrap items-center gap-2 border-b border-[var(--border-subtle)] p-2">
      {[
        { label: 'Zoom In', action: () => void flow.zoomIn({ duration: 160 }) },
        { label: 'Zoom Out', action: () => void flow.zoomOut({ duration: 160 }) },
        { label: 'Fit View', action: () => void flow.fitView({ duration: 160 }) },
        { label: 'Prev State', action: () => step(-1) },
        { label: 'Next State', action: () => step(1) },
      ].map((item) => (
        <button key={item.label} type="button" aria-label={item.label} onClick={item.action} className="interactive min-h-11 rounded border border-[var(--border-default)] px-2 py-2 font-mono text-[10px] text-[var(--text-secondary)]">
          {item.label}
        </button>
      ))}
    </div>
  );
}

export function Workbench() {
  const router = useRouter();
  const params = useSearchParams();
  const [runs, setRuns] = useState<CompiledRunSummary[]>([]);
  const [run, setRun] = useState<CompiledRun | null>(null);
  const [target, setTarget] = useState(params.get('target') === 'berth' ? 'berth' : '');
  const [status, setStatus] = useState('IDLE');
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('tools');
  const [selectedStateId, setSelectedStateId] = useState(params.get('state') ?? '');
  const [toolName, setToolName] = useState('');
  const [approval, setApproval] = useState('');
  const [guard, setGuard] = useState<GuardInfo | null>(null);
  const [execution, setExecution] = useState<Record<string, unknown> | null>(null);
  const [mobilePane, setMobilePane] = useState<'aria' | 'graph' | 'mcp'>('graph');
  const [jobId, setJobId] = useState<string | null>(null);
  const guardDialog = useRef<HTMLDialogElement>(null);
  const runButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = guardDialog.current;
    if (!dialog) return;
    if (guard && !dialog.open) dialog.showModal();
    if (!guard && dialog.open) dialog.close();
  }, [guard]);

  useEffect(() => {
    fetch('/api/runs')
      .then((response) => response.json())
      .then((data: { runs: CompiledRunSummary[] }) => {
        setRuns(data.runs ?? []);
        const requested = params.get('runId');
        const id = requested ?? data.runs?.[0]?.id;
        if (id) loadRun(id);
      })
      .catch(() => setError('Could not load runs'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadRun = useCallback(async (id: string) => {
    const response = await fetch(`/api/runs/${id}`);
    if (!response.ok) return;
    const data = (await response.json()) as CompiledRun;
    setRun(data);
    setStatus('READY');
    const requestedState = params.get('state');
    const nextState = data.states.some((state) => state.id === requestedState)
      ? requestedState
      : data.states[0]?.id;
    setSelectedStateId((current) => current || nextState || '');
    const stateParam = nextState ? `&state=${encodeURIComponent(nextState)}` : '';
    const current = new URL(window.location.href);
    const currentRun = current.searchParams.get('runId');
    const currentState = current.searchParams.get('state');
    if (currentRun !== id || (nextState && currentState !== nextState)) {
      window.history.replaceState(null, '', `/workbench?runId=${id}${stateParam}`);
    }
  }, []);

  const compile = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setStatus('QUEUED');
    setJobId(null);
    try {
      const response = await fetch('/api/compile', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ targetUrl: target || 'berth' }),
      });
      const data = (await response.json()) as { jobId?: string; runId?: string; error?: string };
      if (!response.ok || !data.jobId) throw new Error(data.error ?? 'Compile failed');
      setJobId(data.jobId);
      const poll = async () => {
        const statusResponse = await fetch(`/api/compile?jobId=${encodeURIComponent(data.jobId!)}`);
        const statusData = (await statusResponse.json()) as { status?: string; runId?: string | null; error?: string | null };
        const stage = statusData.status ?? 'queued';
        if (stage === 'cancelled') {
          setStatus('CANCELLED');
          return;
        }
        if (stage === 'error') {
          setStatus('ERROR');
          setError(statusData.error ?? 'Compile failed');
          return;
        }
        if (stage === 'ready' && statusData.runId) {
          setStatus('READY');
          await loadRun(statusData.runId);
          const list = await fetch('/api/runs').then((item) => item.json());
          setRuns(list.runs ?? []);
          router.refresh();
          return;
        }
        setStatus(stage);
        window.setTimeout(poll, 900);
      };
      void poll();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Compile failed');
      setStatus('ERROR');
    }
  };

  const cancelCompile = async () => {
    if (!jobId) return;
    await fetch(`/api/compile?jobId=${encodeURIComponent(jobId)}`, { method: 'DELETE' }).catch(() => undefined);
    setStatus('CANCELLED');
  };

  const selectState = (id: string) => {
    setSelectedStateId(id);
    if (run) window.history.replaceState(null, '', `/workbench?runId=${run.id}&state=${id}`);
  };

  const execute = async (overrideToken?: string) => {
    if (!run || !toolName) return;
    const response = await fetch(`/api/runs/${run.id}/execute`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ toolName, args: {}, approvalToken: overrideToken ?? (approval || undefined) }),
    });
    const data = (await response.json()) as Record<string, unknown>;
    if (response.status === 409) {
      const detail = (data.detail ?? {}) as GuardInfo;
      setGuard({
        toolName: detail.toolName ?? toolName,
        selector: detail.selector ?? '',
        transition: detail.transition ?? '',
        consequence: detail.consequence ?? '',
        targetUrl: detail.targetUrl,
      });
      return;
    }
    setGuard(null);
    setExecution(data);
  };

  const nodes: Node[] = useMemo(() => {
    return (run?.states ?? []).map((state, index) => ({
      id: state.id,
      type: 'stateNode',
      position: { x: state.position?.x ?? 80 + index * 240, y: state.position?.y ?? 60 },
      data: {
        label: state.id,
        role: state.label,
        guarded: state.id.endsWith('_Guard'),
      },
      selected: state.id === selectedStateId,
    }));
  }, [run, selectedStateId]);

  const edges: Edge[] = useMemo(() => {
    return (run?.transitions ?? []).map((transition) => ({
      id: transition.id,
      source: transition.fromStateId,
      target: transition.toStateId,
      label: transition.event,
      animated: transition.fromStateId === selectedStateId,
      style: { stroke: transition.requiresApproval ? 'var(--status-guard)' : 'var(--accent-crimson)' },
      labelStyle: { fill: 'var(--text-secondary)', fontSize: 10 },
    }));
  }, [run, selectedStateId]);

  const selected = run?.states.find((state) => state.id === selectedStateId) ?? run?.states[0];
  const tools = (run?.tools ?? []).filter((tool) => !selected || tool.fromStateId === selected.id || tool.requiresApproval);
  const executeAndReport = async (overrideToken?: string) => {
    try {
      setError('');
      await execute(overrideToken);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'MCP tool execution failed');
    }
  };

  return (
    <main className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] max-lg:h-auto max-lg:min-h-[100dvh] max-lg:overflow-y-auto">
      <h1 className="sr-only">Marrow statechart to MCP compiler bench</h1>
      <header className="shrink-0">
      <form onSubmit={compile} className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] bg-[var(--bg-panel)] px-3 py-2 sm:px-4 z-30">
        <span className="font-mono text-xs font-semibold uppercase tracking-[0.24em]">MARROW</span>
        <input
          type="text"
          inputMode="url"
          aria-label="Target web app URL"
          value={target}
          onChange={(event) => setTarget(event.target.value)}
          placeholder="https://target.app or berth"
          className="h-11 w-full max-w-md rounded-[var(--radius-sm)] min-[1024px]:h-8 border border-[var(--border-default)] bg-[var(--bg-canvas)] px-3 font-mono text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-crimson)] focus:outline-none"
        />
        <button type="button" onClick={() => setTarget('berth')} className="interactive hidden rounded-[var(--radius-xs)] border border-transparent px-2 py-1 font-mono text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:block">BERTH PRESET</button>
        <button type="submit" disabled={status === 'COMPILING'} className="interactive inline-flex h-11 shrink-0 items-center gap-1.5 min-[1024px]:h-8 rounded-[var(--radius-sm)] border border-transparent bg-[var(--accent-crimson)] px-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#090A0C] hover:bg-[#FF6873] hover:shadow-[0_0_18px_rgba(255,77,90,0.35)] disabled:opacity-50">
          COMPILE TARGET
        </button>
        <span aria-live="polite" className="font-mono text-[11px] text-[var(--status-verified)]">
          {stageLabel(status)}
        </span>
        {jobId && ['QUEUED', 'crawling', 'compiling', 'fuzzing'].includes(status) ? (
          <button type="button" onClick={cancelCompile} className="interactive font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--status-guard)]">STOP</button>
        ) : null}
        {status === 'ERROR' ? (
          <button type="button" onClick={(event) => compile(event)} className="interactive font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--accent-crimson)]">RETRY COMPILE</button>
        ) : null}
      </form>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-12">
        <aside aria-label="Workbench tools" className="hidden lg:flex w-14 shrink-0 flex-col items-center gap-2 border-r border-[var(--border-subtle)] bg-[var(--bg-panel)] py-3 z-30">
          <button aria-label="Runs" onClick={() => setTab('pbt')} className="material-icons-outlined interactive flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] border border-transparent text-[18px] text-[var(--text-secondary)] hover:border-[var(--border-default)] hover:text-[var(--text-primary)]"><span aria-hidden="true" className="material-icons-outlined text-[18px]">account_tree</span></button>
          <button aria-label="Berth" onClick={() => setTarget('berth')} className="material-icons-outlined interactive flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] border border-transparent text-[18px] text-[var(--text-secondary)] hover:border-[var(--border-default)] hover:text-[var(--text-primary)]"><span aria-hidden="true" className="material-icons-outlined text-[18px]">lan</span></button>
          <button aria-label="Export" onClick={() => run && router.push(`/exports/${run.id}`)} className="material-icons-outlined interactive flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] border border-transparent text-[18px] text-[var(--text-secondary)] hover:border-[var(--border-default)] hover:text-[var(--text-primary)]"><span aria-hidden="true" className="material-icons-outlined text-[18px]">download</span></button>
        </aside>

        <div className="flex min-h-0 flex-1 flex-col md:grid md:grid-cols-12 lg:col-span-11">
          <div className="flex gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-panel)] p-2 md:hidden">
            {(['aria', 'graph', 'mcp'] as const).map((pane) => (
              <button key={pane} type="button" onClick={() => setMobilePane(pane)} aria-pressed={mobilePane === pane} className={`interactive flex-1 rounded border px-2 py-2 font-mono text-[10px] uppercase ${mobilePane === pane ? 'border-[var(--accent-crimson)] text-[var(--text-primary)]' : 'border-[var(--border-default)] text-[var(--text-secondary)]'}`}>
                {pane}
              </button>
            ))}
          </div>
          {/* Tablet: the left icon rail collapses into a compact horizontal tab bar. */}
          <div className="hidden items-center gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-panel)] p-2 md:flex lg:hidden">
            <button aria-label="Runs" onClick={() => setTab('pbt')} className="interactive flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] border border-transparent text-[18px] text-[var(--text-secondary)] hover:border-[var(--border-default)] hover:text-[var(--text-primary)]"><span aria-hidden="true" className="material-icons-outlined text-[18px]">account_tree</span></button>
            <button aria-label="Berth" onClick={() => setTarget('berth')} className="interactive flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] border border-transparent text-[18px] text-[var(--text-secondary)] hover:border-[var(--border-default)] hover:text-[var(--text-primary)]"><span aria-hidden="true" className="material-icons-outlined text-[18px]">lan</span></button>
            <button aria-label="Export" onClick={() => run && router.push(`/exports/${run.id}`)} className="interactive flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] border border-transparent text-[18px] text-[var(--text-secondary)] hover:border-[var(--border-default)] hover:text-[var(--text-primary)]"><span aria-hidden="true" className="material-icons-outlined text-[18px]">download</span></button>
          </div>
          <div className={`${mobilePane === 'aria' ? 'flex' : 'hidden'} min-h-0 flex-col border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] overflow-hidden md:hidden lg:flex lg:border-b-0 lg:border-r lg:col-span-3`}>
            <div className="border-b border-[var(--border-subtle)] p-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">PANE 1 · TARGET BROWSER AND ARIA</div>
            {selected?.screenshotDataUrl ? (
              <div className="relative m-2 border border-[var(--border-subtle)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={selected.screenshotDataUrl} alt={`Captured state ${selected.id}`} className="w-full" />
                {(() => {
                  const activeId = tools.find((tool) => tool.fromStateId === selected.id)?.anchorId
                    ?? selected.ariaAnchors[0]?.id;
                  const box = selected.ariaAnchors.find((anchor) => anchor.id === activeId)?.boundingBox;
                  if (!box) return null;
                  return (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute border-2 border-[var(--accent-crimson)] shadow-[0_0_0_1px_rgba(255,77,90,0.3)]"
                      style={{
                        left: `${(box.x / 1280) * 100}%`,
                        top: `${(box.y / 800) * 100}%`,
                        width: `${(box.width / 1280) * 100}%`,
                        height: `${(box.height / 800) * 100}%`,
                      }}
                    />
                  );
                })()}
              </div>
            ) : null}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 font-mono text-[11px]">
              {(selected?.ariaAnchors ?? []).map((anchor) => (
                <button
                  key={anchor.id}
                  type="button"
                  onClick={() => setToolName((run?.tools.find((tool) => tool.anchorId === anchor.id)?.name) ?? toolName)}
                  className={`mb-1 flex w-full cursor-pointer justify-between gap-2 rounded-[var(--radius-xs)] border p-2 text-left transition-all duration-150 hover:-translate-y-px hover:border-[var(--accent-crimson)] hover:bg-[var(--accent-crimson-dim)] hover:text-[var(--text-primary)] ${anchor.isDestructive ? 'border-[var(--status-guard)]/50 text-[var(--status-guard)]' : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'}`}
                >
                  <span>{anchor.role}</span>
                  <span className="truncate">{anchor.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className={`${mobilePane === 'graph' ? 'flex' : 'hidden'} relative min-h-[380px] flex-1 flex-col bg-[var(--bg-canvas)] drafting-grid md:col-span-7 md:flex lg:col-span-5`}>
            <ReactFlowProvider>
              <GraphToolbar ids={run?.states.map((state) => state.id) ?? []} selectedStateId={selectedStateId} onSelect={selectState} />
              <div
                className="min-h-[340px] flex-1"
                tabIndex={0}
                aria-label="SCXML statechart canvas"
                onKeyDown={(event) => {
                  const ids = run?.states.map((state) => state.id) ?? [];
                  const index = ids.indexOf(selectedStateId);
                  if (event.key === 'ArrowRight') selectState(ids[(index + 1) % ids.length] ?? '');
                  if (event.key === 'ArrowLeft') selectState(ids[(index - 1 + ids.length) % ids.length] ?? '');
                }}
              >
                <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodeClick={(_, node) => selectState(node.id)} fitView>
                  <Background color="var(--grid-line)" gap={32} />
                  <Controls />
                </ReactFlow>
              </div>
            </ReactFlowProvider>
          </div>

          <div className={`${mobilePane === 'mcp' ? 'flex' : 'hidden'} min-h-0 flex-col border-t border-[var(--border-subtle)] bg-[var(--bg-panel)] overflow-hidden md:col-span-5 md:flex lg:col-span-4 lg:border-t-0 lg:border-l`}>
            <div role="tablist" aria-label="Inspector" onKeyDown={(event) => {
              const tabs: Tab[] = ['tools', 'spec', 'pbt', 'runner'];
              const index = tabs.indexOf(tab);
              if (event.key === 'ArrowRight') setTab(tabs[(index + 1) % tabs.length]!);
              if (event.key === 'ArrowLeft') setTab(tabs[(index - 1 + tabs.length) % tabs.length]!);
            }} className="flex border-b border-[var(--border-subtle)]">
              {([['tools', 'MCP Tools'], ['spec', 'EARS & SCXML'], ['pbt', 'PBT Fuzzer'], ['runner', 'Live Runner']] as Array<[Tab, string]>).map(([id, label]) => (
                <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`min-h-11 flex-1 cursor-pointer px-2 py-2 font-mono text-[10px] uppercase transition-colors hover:bg-[var(--accent-crimson-dim)] md:min-h-9 ${tab === id ? 'text-[var(--accent-crimson)]' : 'text-[var(--text-secondary)]'}`}>{label}</button>
              ))}
            </div>
            <motion.div key={`${tab}-${selectedStateId}`} initial={{ opacity: 0.7, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.16, ease: 'easeOut' }} className="inspector-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 font-mono text-[11px] leading-relaxed text-[var(--text-secondary)]" data-testid="inspector-scroll-region">
              {tab === 'tools' ? (
                <div>
                  {tools.map((tool) => (
                    <button key={tool.name} type="button" onClick={() => { setToolName(tool.name); setTab('runner'); }} className={`mb-2 w-full cursor-pointer rounded border p-2 text-left transition-all duration-150 hover:-translate-y-px hover:border-[var(--accent-crimson)] hover:bg-[var(--accent-crimson-dim)] ${toolName === tool.name ? 'border-[var(--accent-crimson)]' : 'border-[var(--border-subtle)]'}`}>
                      <div className="text-[var(--text-primary)]">{tool.name}</div>
                      <div className="mt-1">{tool.description}</div>
                      {tool.requiresApproval ? <div className="mt-1 text-[var(--status-guard)]">APPROVAL REQUIRED</div> : null}
                    </button>
                  ))}
                </div>
              ) : null}
              {tab === 'spec' ? (
                <div>
                  <pre className="whitespace-pre-wrap">{run?.earsMarkdown ?? 'No compiled specification'}</pre>
                  <details className="mt-4"><summary>SCXML</summary><pre className="mt-2 whitespace-pre-wrap">{run?.scxmlXml ?? ''}</pre></details>
                </div>
              ) : null}
              {tab === 'pbt' ? (
                <div>
                  <p className={run?.pbtReport?.passed ? 'text-[var(--status-verified)]' : 'text-[var(--status-guard)]'}>
                    {run?.pbtReport ? `${run.pbtReport.runsExecuted} runs · ${run.pbtReport.passed ? 'VERIFIED' : 'COUNTEREXAMPLE FOUND'}` : 'NO REPORT'}
                  </p>
                  <pre className="mt-2 whitespace-pre-wrap">{(run?.pbtReport?.invariantsChecked ?? []).join('\n')}</pre>
                </div>
              ) : null}
              {tab === 'runner' ? (
                <div>
                  <label className="block">Tool
                    <select value={toolName} onChange={(event) => setToolName(event.target.value)} className="mt-1 w-full cursor-pointer border border-[var(--border-default)] bg-[var(--bg-canvas)] p-2 hover:border-[var(--accent-crimson)] focus:border-[var(--accent-crimson)]">
                      <option value="">Select tool</option>
                      {(run?.tools ?? []).map((tool) => <option key={tool.name} value={tool.name}>{tool.name}</option>)}
                    </select>
                  </label>
                  <label className="mt-3 block">Approval token
                    <input value={approval} onChange={(event) => setApproval(event.target.value)} placeholder="VOID for guarded tools" className="mt-1 w-full cursor-pointer border border-[var(--border-default)] bg-[var(--bg-canvas)] p-2 hover:border-[var(--accent-crimson)] focus:border-[var(--accent-crimson)]" />
                  </label>
                  <button ref={runButton} type="button" onClick={() => execute()} className="mt-3 cursor-pointer rounded bg-[var(--accent-crimson)] px-3 py-2 text-[#090A0C] transition-all duration-150 hover:brightness-110 hover:shadow-[0_0_18px_rgba(255,77,90,0.25)] active:scale-[0.98]">RUN MCP TOOL</button>
                  {execution ? <pre className="mt-3 whitespace-pre-wrap">{JSON.stringify(execution, null, 2)}</pre> : null}
                  {execution?.screenshotDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={String(execution.screenshotDataUrl)} alt="Live execution result" className="mt-3 w-full border border-[var(--border-subtle)]" />
                  ) : null}
                </div>
              ) : null}
            </motion.div>
          </div>
        </div>
      </div>

      <div aria-live="assertive" role="alert" className="sr-only">
        {guard ? `Guardrail approval required for ${guard.toolName} on ${guard.targetUrl ?? 'the target'}` : ''}
      </div>

      {error ? <div role="alert" className="fixed bottom-4 left-4 z-60 max-w-md border border-[var(--status-error)] bg-[var(--bg-surface)] p-3 font-mono text-xs">{error}</div> : null}

      <dialog ref={guardDialog} className="guardrail-dialog fixed inset-0 z-50 m-auto max-w-md rounded-[var(--radius-md)] border border-[var(--status-guard)]/60 bg-[var(--bg-surface)] p-6 text-[var(--text-primary)] shadow-2xl backdrop:bg-black/75">
        <h2 className="font-mono text-sm uppercase tracking-[0.12em] text-[var(--status-guard)]">GUARDRAIL INTERCEPTOR</h2>
        <p className="mt-3 font-mono text-xs">Tool: {guard?.toolName}</p>
        <p className="mt-1 font-mono text-xs">Selector: {guard?.selector}</p>
        <p className="mt-1 font-mono text-xs">Target: {guard?.targetUrl ?? 'n/a'}</p>
        <p className="mt-1 font-mono text-xs">Transition: {guard?.transition}</p>
        <p className="mt-1 font-mono text-xs">Consequence: {guard?.consequence}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => { setGuard(null); runButton.current?.focus(); }} className="cursor-pointer rounded border border-[var(--border-default)] px-3 py-2 font-mono text-xs transition-colors hover:border-[var(--text-primary)] hover:bg-[var(--bg-elevated)]">CANCEL</button>
          <button type="button" onClick={() => { setApproval('VOID'); void execute('VOID'); }} className="cursor-pointer rounded bg-[var(--status-guard)] px-3 py-2 font-mono text-xs text-[#090A0C] transition-all hover:brightness-110 hover:shadow-[0_0_18px_rgba(245,183,73,0.28)] active:scale-[0.98]">APPROVE EXECUTION</button>
        </div>
      </dialog>
    </main>
  );
}
