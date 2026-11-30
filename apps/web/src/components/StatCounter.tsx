 'use client';

import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'motion/react';

export function StatCounter({ value, label }: { value: number; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (reduced) {
      setShown(value);
      return;
    }
    let frame = 0;
    const started = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / 420);
      setShown(Math.round(value * progress));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, reduced, value]);

  return (
    <div ref={ref} className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-panel)] p-5 transition-colors duration-200 hover:border-[var(--border-active)]">
      <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)]">{label}</dt>
      <dd data-testid="stat-counter" className="mono mt-2 text-2xl font-semibold text-[var(--text-primary)] tabular-nums">{shown}</dd>
    </div>
  );
}
