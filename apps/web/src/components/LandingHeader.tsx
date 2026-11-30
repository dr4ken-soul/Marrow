'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

export function LandingHeader() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const links = [
    { href: '/#pipeline', label: 'Pipeline' },
    { href: '/specimen', label: 'Berth Target' },
    { href: '/#kiro-stack', label: 'Kiro Stack' },
  ];

  return (
    <header className="sticky top-0 z-30 w-full border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-mono text-xs font-semibold uppercase tracking-[0.28em] text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-crimson)]"
        >
          {/* Logo slot: replace with /logo.svg once supplied or approved */}
          MARROW
        </Link>
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7 font-mono text-xs uppercase tracking-[0.14em] text-[var(--text-secondary)]">
          {links.map((link) => (
            <Link key={link.label} href={link.href} className="hover:text-[var(--text-primary)] transition-colors duration-150">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2.5">
          <Link
            href="/workbench"
            className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--accent-crimson)] px-3.5 py-2 sm:px-4 font-mono text-[11px] sm:text-xs font-medium uppercase tracking-[0.12em] text-[#090A0C] hover:bg-[#FF6873] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--text-primary)]"
          >
            OPEN WORKBENCH
          </Link>
          <button
            ref={trigger}
            type="button"
            aria-expanded={open}
            aria-controls="mobile-nav-drawer"
            aria-label="Toggle navigation menu"
            onClick={() => setOpen((value) => !value)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-panel)] text-[var(--text-primary)] md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-crimson)]"
          >
            <span aria-hidden="true" className="material-icons-outlined text-[18px]">{open ? 'close' : 'menu'}</span>
          </button>
        </div>
      </div>
      {open ? (
        <>
          <div aria-hidden="true" onClick={() => setOpen(false)} className="fixed inset-0 top-14 z-45 bg-black/75 backdrop-blur-xs md:hidden" />
          <nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            className="fixed inset-x-0 top-14 z-50 flex flex-col gap-1 border-b border-[var(--border-default)] bg-[var(--bg-panel)] px-4 py-4 shadow-2xl md:hidden"
          >
            {[...links, { href: '/workbench', label: 'Open Workbench' }].map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setOpen(false)}
                className="flex min-h-[44px] items-center justify-between border-b border-[var(--border-subtle)] last:border-b-0 font-mono text-xs uppercase tracking-[0.14em] text-[var(--text-primary)]"
              >
                {link.label}
                <span aria-hidden="true" className="material-icons-outlined text-[16px]">chevron_right</span>
              </Link>
            ))}
          </nav>
        </>
      ) : null}
    </header>
  );
}
