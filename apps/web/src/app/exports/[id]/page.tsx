import { notFound } from 'next/navigation';
import Link from 'next/link';
import { emitFiles, getRun } from '@marrow/core';
import { ExportInspector } from '@/components/ExportInspector';

export const dynamic = 'force-dynamic';

export default async function ExportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = await getRun(id);
  if (!run) notFound();
  return (
    <main className="min-h-screen bg-[var(--bg-canvas)]">
      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-panel)] px-4 py-3">
        <Link href="/workbench" className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--text-primary)]">MARROW</Link>
      </div>
      <ExportInspector id={id} files={{ ...emitFiles(run) }} />
    </main>
  );
}
