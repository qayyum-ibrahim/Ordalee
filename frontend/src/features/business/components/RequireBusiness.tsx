'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LoadError } from '@/components/ui/load-error';
import { useMyBusiness } from '../hooks/useMyBusiness';
import { useSyncOnReconnect } from '@/features/receipts/offline/useSyncOnReconnect';

export function RequireBusiness({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data: business, isLoading, isError, refetch } = useMyBusiness();
  useSyncOnReconnect(business ?? undefined);
  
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