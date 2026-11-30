'use client';

import { motion } from 'motion/react';
import { useEffect, useState } from 'react';

export interface HeroStateDatum {
  id: string;
  label: string;
  anchorName: string;
  anchorLocator: string;
  toolName: string;
  ears: string;
  guarded: boolean;
}

interface Props {
  states: HeroStateDatum[];
  runId: string | null;
}

export function HeroDissector({ states, runId }: Props) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (selectedIndex >= states.length) setSelectedIndex(0);
  }, [states.length, selectedIndex]);

  const selected = states[selectedIndex];

  if (!selected) {
    return (
      <div className="relative z-20 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-panel)]/95 p-6 font-mono text-xs text-[var(--text-secondary)]">
        NO COMPILED RUN YET. OPEN THE WORKBENCH TO COMPILE BERTH.
        <div className="mt-3">
          <a href="/workbench?target=berth" className="text-[var(--accent-crimson)] underline">OPEN WORKBENCH</a>
        </div>
      </div>
    );
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      setSelectedIndex((index) => (index + 1) % states.length);
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      setSelectedIndex((index) => (index - 1 + states.length) % states.length);
    }
  };

  return (
    <div className="relative z-20 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-panel)]/95 shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 font-mono text-[11px] text-[var(--text-secondary)]">
        <span data-testid="dissector-toolbar">BERTH CUSTOMS DISPATCH · STATE: {selected.id}</span>
        <a href={`/exports/${runId ?? ''}`} className="hover:text-[var(--text-primary)]">EXPORT</a>
      </div>
      <div
        role="group"
        aria-label="Berth compiled states"
        onKeyDown={onKeyDown}
        className="grid grid-cols-1 divide-y divide-[var(--border-subtle)] md:grid-cols-3 md:divide-x md:divide-y-0"
      >
        <div className="p-3">
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">A. SCXML STATES</p>
          {states.map((state, index) => (
            <button
              key={state.id}
              type="button"
              aria-pressed={index === selectedIndex}
              onClick={() => setSelectedIndex(index)}
              className={`mb-1.5 w-full flex items-center justify-between rounded-[var(--radius-xs)] border px-3 py-2 text-left font-mono text-xs ${
                index === selectedIndex
                  ? state.guarded
                    ? 'border-[var(--status-guard)]/50 bg-[var(--status-guard-dim)] text-[var(--status-guard)]'
                    : 'border-[var(--border-active)] bg-[var(--accent-crimson-dim)] text-[var(--text-primary)]'
                  : 'border-transparent bg-[var(--bg-canvas)]/60 text-[var(--text-secondary)] hover:border-[var(--border-default)]'
              }`}
            >
              <span>{state.id}{state.guarded ? ' [GUARDED]' : ''}</span>
              {state.guarded ? <span aria-hidden="true" className="material-icons-outlined text-[16px]">shield</span> : null}
            </button>
          ))}
        </div>
        <motion.div
          key={`aria-${selected.id}`}
          initial={{ opacity: 0.7, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="p-3"
        >
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">B. MATCHED ARIA ANCHOR</p>
          <div data-testid="hero-anchor" className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-[11px] text-[var(--text-secondary)]">
            <div className="text-[var(--text-primary)]">{selected.anchorName}</div>
            <div className="mt-1 break-all">{selected.anchorLocator}</div>
          </div>
          <svg viewBox="0 0 200 24" className="mt-3 h-6 w-full" aria-hidden="true">
            <line x1="0" y1="12" x2="200" y2="12" stroke="var(--border-default)" />
            <line key={selected.id} x1="0" y1="12" x2="200" y2="12" stroke="var(--accent-crimson)" strokeWidth="2" className="signal-pulse" />
          </svg>
        </motion.div>
        <motion.div
          key={`mcp-${selected.id}`}
          initial={{ opacity: 0.7, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="p-3"
        >
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">C. COMPILED MCP CALL</p>
          <div data-testid="hero-tool" className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-[11px] text-[var(--text-secondary)]">
            <div className="text-[var(--status-verified)]">{selected.toolName}</div>
            <div className="mt-2 leading-relaxed">{selected.ears}</div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
