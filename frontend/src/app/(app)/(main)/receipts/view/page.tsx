'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { offlineDb, PendingReceipt } from '@/lib/offline/db';
import { Business } from '@/features/business/api/businessApi';
import { useMyBusiness } from '@/features/business/hooks/useMyBusiness';
import { getReceiptByClientIdRequest, getReceiptRequest } from '@/features/receipts/api/receiptsApi';
import { ReceiptLoading, ReceiptLoadError } from '@/features/receipts/components/ReceiptLoading';
import { ReceiptSummaryCard } from '@/features/receipts/components/ReceiptSummaryCard';
import { pendingToReceipt } from '@/features/receipts/offline/pendingToReceipt';

function SyncedReceipt({ id, clientReceiptId, business }: { id?: string; clientReceiptId?: string; business: Business }) {
  const { data: receipt, isError, refetch } = useQuery({
    queryKey: id ? ['receipt', business._id, id] : ['receipt', 'by-client-id', business._id, clientReceiptId],
    queryFn: () => (id ? getReceiptRequest(business._id, id) : getReceiptByClientIdRequest(business._id, clientReceiptId!)),
  });

  if (receipt) return <ReceiptSummaryCard receipt={receipt} business={business} />;
  return isError ? <ReceiptLoadError onRetry={() => void refetch()} /> : <ReceiptLoading />;
}

// A receipt made on this device. Shows the copy waiting to sync, then
// switches to the server's copy once it is there.
function DeviceReceipt({ clientReceiptId, business }: { clientReceiptId: string; business: Business }) {
  const [pending, setPending] = useState<PendingReceipt | null | 'loading'>('loading');

  useEffect(() => {
    let cancelled = false;
    async function check() {
      const record = await offlineDb.pendingReceipts.get(clientReceiptId);
      if (!cancelled) setPending(record ?? null);
    }
    void check();
    const interval = setInterval(check, 1000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [clientReceiptId]);

  if (pending === 'loading') return <ReceiptLoading />;
  if (!pending) return <SyncedReceipt clientReceiptId={clientReceiptId} business={business} />;
  return (
    <ReceiptSummaryCard receipt={pendingToReceipt(pending, business)} business={business}
      syncStatus={pending.syncStatus === 'failed' ? 'failed' : 'waiting'} />
  );
}

function ReceiptView() {
  const params = useSearchParams();
  const { data: business } = useMyBusiness();
  const id = params.get('id');
  const ref = params.get('ref');

  if (!business) return <ReceiptLoading />;
  if (ref) return <DeviceReceipt key={ref} clientReceiptId={ref} business={business} />;
  return <SyncedReceipt key={id} id={id ?? ''} business={business} />;
}

export default function ReceiptViewPage() {
  return (
    <Suspense fallback={<ReceiptLoading />}>
      <ReceiptView />
    </Suspense>
  );
}
