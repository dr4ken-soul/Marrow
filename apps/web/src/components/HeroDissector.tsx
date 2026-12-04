 'use client';

import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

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

const TOUR_INTERVAL_MS = 2800;
const easeOut = [0, 0, 0.2, 1] as const;

export function HeroDissector({ states, runId }: Props) {
  const reducedMotion = useReducedMotion();
  const [selectedIndex, setSelectedIndex] = useState(0);
  // Start paused until the client media query is known. Initializing from a
  // null reduced-motion value briefly enabled autoplay for reduced-motion
  // users and rendered the wrong toggle state during hydration.
  const [autoPlaying, setAutoPlaying] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pressedIndex, setPressedIndex] = useState<number | null>(null);
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const pressTimer = useRef<number | undefined>(undefined);

  const placeCursor = (index: number) => {
    const button = buttonRefs.current[index];
    if (!button) return;
    setCursor({
      x: button.offsetLeft + button.offsetWidth - 20,
      y: button.offsetTop + button.offsetHeight / 2 - 7,
    });
  };

  useEffect(() => {
    if (selectedIndex >= states.length) setSelectedIndex(0);
  }, [states.length, selectedIndex]);

  useEffect(() => {
    setAutoPlaying(reducedMotion === false);
  }, [reducedMotion]);

  useEffect(() => {
    placeCursor(selectedIndex);
    const onResize = () => placeCursor(selectedIndex);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [selectedIndex, states.length]);

  useEffect(() => {
    if (!autoPlaying || hovered || focused || reducedMotion || states.length < 2) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      const next = (selectedIndex + 1) % states.length;
      placeCursor(next);
      setPressedIndex(next);
      pressTimer.current = window.setTimeout(() => {
        setSelectedIndex(next);
        setPressedIndex(null);
      }, 160);
    }, TOUR_INTERVAL_MS);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(pressTimer.current);
    };
  }, [autoPlaying, focused, hovered, reducedMotion, selectedIndex, states.length]);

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

  const selectState = (index: number) => {
    window.clearTimeout(pressTimer.current);
    setSelectedIndex(index);
    setPressedIndex(null);
    setAutoPlaying(false);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      selectState((selectedIndex + 1) % states.length);
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      selectState((selectedIndex - 1 + states.length) % states.length);
    }
  };

  return (
    <div
      className="relative z-20 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-panel)]/95 shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={() => setFocused(false)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 font-mono text-[11px] text-[var(--text-secondary)]">
        <span data-testid="dissector-toolbar" className="inline-flex items-center gap-2">
          BERTH CUSTOMS DISPATCH · STATE:
          <motion.span key={selected.id} initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.16 }} className="text-[var(--text-primary)]">
            {selected.id}
          </motion.span>
        </span>
        <span className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Reset dissector to first state"
            onClick={() => { setSelectedIndex(0); setAutoPlaying(false); }}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] border border-[var(--border-default)] px-2 py-1 uppercase tracking-[0.08em] transition-colors duration-150 hover:border-[var(--border-active)] hover:text-[var(--text-primary)]"
          >
            <span aria-hidden="true" className="material-icons-outlined text-[16px]">refresh</span>
            RESET
          </button>
          <button
            type="button"
            aria-label={autoPlaying ? 'Pause automatic state tour' : 'Play automatic state tour'}
            aria-pressed={autoPlaying}
            onClick={() => setAutoPlaying((value) => !value)}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] border border-[var(--border-default)] px-2 py-1 uppercase tracking-[0.08em] transition-colors duration-150 hover:border-[var(--border-active)] hover:text-[var(--text-primary)]"
          >
            <span aria-hidden="true" className="material-icons-outlined text-[16px]">{autoPlaying ? 'stop' : 'play_arrow'}</span>
            {autoPlaying ? 'AUTO TOUR' : 'PLAY TOUR'}
          </button>
          <a href={`/exports/${runId ?? ''}`} className="hover:text-[var(--text-primary)]">EXPORT</a>
        </span>
      </div>

      <div aria-hidden="true" className="h-px w-full bg-[var(--border-subtle)]">
        {autoPlaying ? (
          <div
            key={`${selected.id}-${hovered || focused ? 'paused' : 'running'}`}
            className="tour-progress h-px origin-left bg-[var(--accent-crimson)]"
            style={{ animationPlayState: hovered || focused ? 'paused' : 'running' }}
          />
        ) : null}
      </div>

      <div
        role="group"
        aria-label="Berth compiled states"
        onKeyDown={onKeyDown}
        className="grid grid-cols-1 divide-y divide-[var(--border-subtle)] md:grid-cols-3 md:divide-x md:divide-y-0"
      >
        <div className="relative p-3">
          {autoPlaying && !hovered && !focused && !reducedMotion ? (
            <motion.span
              data-testid="tour-cursor"
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 z-30 h-3.5 w-3.5 rounded-full border-2 border-[var(--accent-crimson)] bg-[var(--accent-crimson-dim)] shadow-[0_0_12px_rgba(255,77,90,0.7)]"
              initial={false}
              animate={{ x: cursor.x, y: cursor.y, scale: pressedIndex === null ? 1 : 0.65 }}
              transition={{ x: { duration: 0.2, ease: easeOut }, y: { duration: 0.2, ease: easeOut }, scale: { duration: 0.14 } }}
            />
          ) : null}
          <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
            <span>A. SCXML STATES</span>
            <span className="tabular-nums">{String(selectedIndex + 1).padStart(2, '0')} / {String(states.length).padStart(2, '0')}</span>
          </div>
          {states.map((state, index) => (
            <button
              key={state.id}
              ref={(element) => { buttonRefs.current[index] = element; }}
              type="button"
              aria-pressed={index === selectedIndex}
              onClick={() => selectState(index)}
              className={`relative mb-1.5 flex w-full items-center justify-between rounded-[var(--radius-xs)] border px-3 py-2 text-left font-mono text-xs transition-all duration-200 ${pressedIndex === index ? 'scale-[0.97]' : 'scale-100'} ${
                index === selectedIndex
                  ? state.guarded
                    ? 'border-[var(--status-guard)]/50 bg-[var(--status-guard-dim)] text-[var(--status-guard)]'
                    : 'border-[var(--border-active)] bg-[var(--accent-crimson-dim)] text-[var(--text-primary)]'
                  : 'border-transparent bg-[var(--bg-canvas)]/60 text-[var(--text-secondary)] hover:border-[var(--border-default)]'
              }`}
            >
              {index === selectedIndex ? (
                <motion.span
                  layoutId="hero-active-state-marker"
                  aria-hidden="true"
                  className={`absolute inset-y-0 left-0 w-0.5 ${state.guarded ? 'bg-[var(--status-guard)]' : 'bg-[var(--accent-crimson)]'}`}
                  transition={{ duration: 0.2, ease: easeOut }}
                />
              ) : null}
              <span className="relative">{state.id}{state.guarded ? ' [GUARDED]' : ''}</span>
              {state.guarded ? <span aria-hidden="true" className="material-icons-outlined relative text-[16px]">shield</span> : null}
            </button>
          ))}
        </div>

        <motion.div
          key={`aria-${selected.id}`}
          initial={{ opacity: 0, x: reducedMotion ? 0 : 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.2, delay: reducedMotion ? 0 : 0.04, ease: easeOut }}
          className="p-3"
        >
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">B. MATCHED ARIA ANCHOR</p>
          <motion.div
            key={`anchor-card-${selected.id}`}
            initial={{ borderColor: 'var(--accent-crimson)' }}
            animate={{ borderColor: 'var(--border-subtle)' }}
            transition={{ duration: 0.5, ease: easeOut }}
            data-testid="hero-anchor"
            className="rounded-[var(--radius-sm)] border bg-[var(--bg-canvas)] p-3 font-mono text-[11px] text-[var(--text-secondary)]"
          >
            <div className="text-[var(--text-primary)]">{selected.anchorName}</div>
            <div className="mt-1 break-all">{selected.anchorLocator}</div>
          </motion.div>
          <svg viewBox="0 0 200 24" className="mt-3 h-6 w-full" aria-hidden="true">
            <line x1="0" y1="12" x2="200" y2="12" stroke="var(--border-default)" />
            <line key={selected.id} x1="0" y1="12" x2="200" y2="12" stroke="var(--accent-crimson)" strokeWidth="2" className="signal-pulse" />
          </svg>
        </motion.div>

        <motion.div
          key={`mcp-${selected.id}`}
          initial={{ opacity: 0, x: reducedMotion ? 0 : 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.2, delay: reducedMotion ? 0 : 0.08, ease: easeOut }}
          className="p-3"
        >
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">C. COMPILED MCP CALL</p>
          <motion.div
            key={`tool-card-${selected.id}`}
            initial={{ borderColor: 'var(--accent-crimson)' }}
            animate={{ borderColor: 'var(--border-subtle)' }}
            transition={{ duration: 0.5, ease: easeOut }}
            data-testid="hero-tool"
            className="rounded-[var(--radius-sm)] border bg-[var(--bg-canvas)] p-3 font-mono text-[11px] text-[var(--text-secondary)]"
          >
            <motion.div key={`tool-name-${selected.id}`} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18, ease: easeOut }} className="text-[var(--status-verified)]">
              {selected.toolName}
            </motion.div>
            <div className="mt-2 leading-relaxed">{selected.ears}</div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
