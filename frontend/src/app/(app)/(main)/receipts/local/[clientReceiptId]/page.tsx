'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { offlineDb, PendingReceipt } from '@/lib/offline/db';
import { useMyBusiness } from '@/features/business/hooks/useMyBusiness';
import { pendingToReceipt } from '@/features/receipts/offline/pendingToReceipt';
import { ReceiptSummaryCard } from '@/features/receipts/components/ReceiptSummaryCard';
import { ReceiptLoading } from '@/features/receipts/components/ReceiptLoading';

export default function LocalReceiptPage() {
  const { clientReceiptId } = useParams<{ clientReceiptId: string }>();
  const router = useRouter();
  const { data: business } = useMyBusiness();
  const [pending, setPending] = useState<PendingReceipt | null | 'loading'>('loading');

  useEffect(() => {
    let cancelled = false;

    async function checkStatus() {
      const record = await offlineDb.pendingReceipts.get(clientReceiptId);
      if (cancelled) return;
      if (!record) {
        // Already synced and removed from the queue — hand off to the
        // canonical server-backed page instead of duplicating it here.
        router.replace(`/receipts/by-client-id/${clientReceiptId}`);
        return;
      }
      setPending(record);
    }

    checkStatus();
    // This screen is only open briefly, right after saving — a 1s poll
    // is imperceptible and avoids pulling in a live-query dependency for
    // one page.
    const interval = setInterval(checkStatus, 1000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [clientReceiptId, router]);

  if (!business || pending === 'loading' || pending === null) return <ReceiptLoading />;

  return (
    <ReceiptSummaryCard receipt={pendingToReceipt(pending, business)} business={business}
      syncStatus={pending.syncStatus === 'failed' ? 'failed' : 'waiting'} />
  );
}
