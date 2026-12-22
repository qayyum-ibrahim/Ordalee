'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { getReceiptByClientIdRequest } from '@/features/receipts/api/receiptsApi';
import { useMyBusiness } from '@/features/business/hooks/useMyBusiness';
import { ReceiptSummaryCard } from '@/features/receipts/components/ReceiptSummaryCard';
import { ReceiptLoading, ReceiptLoadError } from '@/features/receipts/components/ReceiptLoading';

export default function ReceiptByClientIdPage() {
  const { clientReceiptId } = useParams<{ clientReceiptId: string }>();
  const { data: business } = useMyBusiness();

  const { data: receipt, isError, refetch } = useQuery({
    queryKey: ['receipt', 'by-client-id', business?._id, clientReceiptId],
    queryFn: () => getReceiptByClientIdRequest(business!._id, clientReceiptId),
    enabled: !!business,
  });

  if (isError && !receipt) return <ReceiptLoadError onRetry={() => void refetch()} />;
  if (!receipt || !business) return <ReceiptLoading />;
  return <ReceiptSummaryCard receipt={receipt} business={business} />;
}