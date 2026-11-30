'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { ensureSessionAction } from './actions';

export function BerthBootstrap() {
  const router = useRouter();
  useEffect(() => {
    void ensureSessionAction().then(() => router.refresh());
  }, [router]);
  return (
    <div className="min-h-screen bg-[#f4f5f7] p-8 font-mono text-xs text-[#33465b]">
      INITIALIZING BERTH SESSION
    </div>
  );
}
