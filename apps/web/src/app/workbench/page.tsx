import { Suspense } from 'react';
import { Workbench } from '@/components/Workbench';

export const dynamic = 'force-dynamic';

export default function WorkbenchPage() {
  return (
    <Suspense fallback={<div className="p-6 font-mono text-xs text-[var(--text-secondary)]">LOADING COMPILER BENCH</div>}>
      <Workbench />
    </Suspense>
  );
}
