'use client';

import { useState } from 'react';

interface Props {
  id: string;
  files: Record<string, string>;
}

export function ExportInspector({ id, files }: Props) {
  const names = Object.keys(files);
  const [active, setActive] = useState(names[0] ?? '');
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(files[active] ?? '');
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <h1 className="font-[var(--font-display)] text-2xl font-bold uppercase">COMPILED PACKAGE</h1>
          <p className="mono mt-1 text-xs text-[var(--text-secondary)]">RUN {id.slice(0, 8)}</p>
        </div>
        <a href={`/api/exports/${id}/download`} className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--accent-crimson)] px-4 py-2 font-mono text-xs font-semibold uppercase text-[#090A0C]">
          <span aria-hidden="true" className="material-icons-outlined text-[18px]">download</span>
          DOWNLOAD .ZIP BUNDLE
        </a>
      </div>
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <nav aria-label="Package files" className="lg:col-span-3">
          <ul className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-panel)]">
            {names.map((name) => (
              <li key={name}>
                <button type="button" onClick={() => setActive(name)} aria-current={active === name ? 'true' : undefined} className={`interactive flex w-full items-center gap-2 border-b border-[var(--border-subtle)] px-3 py-2 text-left font-mono text-xs last:border-b-0 ${active === name ? 'bg-[var(--accent-crimson-dim)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'}`}>
                  <span aria-hidden="true" className="material-icons-outlined text-[16px]">chevron_right</span>
                  {name}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <section className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-panel)] lg:col-span-9">
          <header className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-2">
            <span className="font-mono text-xs text-[var(--text-primary)]">{active}</span>
            <button type="button" onClick={copy} className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-secondary)]">
              <span aria-hidden="true" className="material-icons-outlined text-[16px]">{copied ? 'check' : 'content_copy'}</span>
              {copied ? 'COPIED' : 'COPY FILE'}
            </button>
          </header>
          <pre className="mono max-h-[70vh] overflow-auto p-4 text-xs leading-relaxed text-[var(--text-secondary)]">{files[active]}</pre>
        </section>
      </div>
    </div>
  );
}
