'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LoadError } from '@/components/ui/load-error';
import { saveLocalBusiness } from '@/lib/offline/localSession';
import { keepRecentData } from '@/features/receipts/offline/keepRecentData';
import { warmReceiptPdf } from '@/features/receipts/hooks/useShareReceipt';
import { useMyBusiness } from '../hooks/useMyBusiness';
import { useSyncOnReconnect } from '@/features/receipts/offline/useSyncOnReconnect';

export function RequireBusiness({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data: business, isLoading, isError, refetch } = useMyBusiness();
  useSyncOnReconnect(business ?? undefined);

  useEffect(() => {
    if (business) saveLocalBusiness(business);
  }, [business]);

  // Get the device ready for the next time there is no internet.
  const businessId = business?._id;
  useEffect(() => {
    if (!businessId) return;
    const keep = () => void keepRecentData(businessId);
    const timer = setTimeout(keep, 3000); // Let the screen load first.
    const cancelWarm = warmReceiptPdf();
    window.addEventListener('receipt-synced', keep);
    return () => {
      clearTimeout(timer);
      cancelWarm();
      window.removeEventListener('receipt-synced', keep);
    };
  }, [businessId]);
  
  useEffect(() => {
    if (!isLoading && business === null) {
      router.replace('/business/setup');
    }
  }, [isLoading, business, router]);

  if (isLoading) return <div className="min-h-screen bg-background" />;
  if (!business && isError) {
    return (
      <main className="mx-auto max-w-md p-5 pt-16">
        <LoadError message="We couldn't open your business." onRetry={() => void refetch()} />
      </main>
    );
  }
  if (!business) return null;
  return <>{children}</>;
}