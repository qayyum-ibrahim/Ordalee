'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { getReceiptRequest } from '@/features/receipts/api/receiptsApi';
import { useMyBusiness } from '@/features/business/hooks/useMyBusiness';
import { ReceiptSummaryCard } from '@/features/receipts/components/ReceiptSummaryCard';
import { ReceiptLoading, ReceiptLoadError } from '@/features/receipts/components/ReceiptLoading';

export default function ReceiptDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: business } = useMyBusiness();

  const { data: receipt, isError, refetch } = useQuery({
    queryKey: ['receipt', business?._id, id],
    queryFn: () => getReceiptRequest(business!._id, id),
    enabled: !!business,
  });

  if (isError && !receipt) return <ReceiptLoadError onRetry={() => void refetch()} />;
  if (!receipt || !business) return <ReceiptLoading />;

  return <ReceiptSummaryCard receipt={receipt} business={business} />;
}