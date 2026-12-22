'use client';

import { useEffect } from 'react';
import { releaseInterruptedSyncs, syncAllPending } from './syncEngine';
import { Business } from '@/features/business/api/businessApi';

// Weak networks often recover without the browser noticing, so waiting for
// the 'online' event alone is not enough.
const RETRY_MS = 30 * 1000;

let releasedOnStart = false;

export function useSyncOnReconnect(business: Business | undefined) {
  useEffect(() => {
    if (!business) return;
    const current = business;

    async function start() {
      if (!releasedOnStart) {
        releasedOnStart = true;
        await releaseInterruptedSyncs();
      }
      // Receipts may still be queued from an earlier session.
      await syncAllPending(current);
    }
    function sync() {
      if (navigator.onLine) void syncAllPending(current);
    }

    void start();
    window.addEventListener('online', sync);
    const interval = setInterval(sync, RETRY_MS);
    return () => {
      window.removeEventListener('online', sync);
      clearInterval(interval);
    };
  }, [business]);
}
