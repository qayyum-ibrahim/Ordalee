'use client';

import { useEffect } from 'react';
import { toast } from 'sonner';

export function OfflineToastListener() {
  useEffect(() => {
    // After a normal save the receipt itself says "Saved". Only mention
    // syncing when the connection was lost first.
    let wasOffline = false;
    function handleOffline() {
      wasOffline = true;
    }
    function handleOnline() {
      toast.info('Back online. Syncing…');
    }
    function handleSynced() {
      if (!wasOffline) return;
      wasOffline = false;
      toast.success('Everything is synced.');
    }
    function handleReconciled(e: Event) {
      const { provisional, actual } = (e as CustomEvent).detail;
      toast.info(`Receipt number updated from ${provisional} to ${actual} after syncing.`);
    }

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    window.addEventListener('receipt-synced', handleSynced);
    window.addEventListener('receipt-number-reconciled', handleReconciled);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('receipt-synced', handleSynced);
      window.removeEventListener('receipt-number-reconciled', handleReconciled);
    };
  }, []);

  return null;
}