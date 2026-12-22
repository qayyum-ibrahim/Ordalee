'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { CreateReceiptInput } from '@/features/receipts/api/receiptsApi';
import { ReceiptForm } from '@/features/receipts/components/ReceiptForm';
import { useMyBusiness } from '@/features/business/hooks/useMyBusiness';
import { createReceiptOffline } from '@/features/receipts/offline/createReceiptOffline';
import { useCustomers } from '@/features/customers/hooks/useCustomers';
import { ProductInput } from '@/features/products/api/productsApi';
import { useProducts } from '@/features/products/hooks/useProducts';
import { addProducts } from '@/features/products/offline/productSync';
import { deviceReceiptLink } from '@/features/receipts/utils/receiptLinks';
import { Skeleton } from '@/components/ui/skeleton';

export default function NewReceiptPage() {
  const router = useRouter();
  const { data: business, isLoading: businessLoading } = useMyBusiness();
  const { products } = useProducts(business?._id);
  const { customers } = useCustomers(business?._id);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(false);

  async function handleSubmit(input: Omit<CreateReceiptInput, 'clientReceiptId'>, newProducts: ProductInput[]) {
    if (!business) return;
    setIsSaving(true);
    setError(false);
    try {
      const { clientReceiptId } = await createReceiptOffline(business, input);
      // The sale matters most: a product that can't be saved must not stop it.
      await addProducts(business._id, newProducts).catch(() => {});
      router.push(deviceReceiptLink(clientReceiptId));
    } catch {
      setError(true);
    } finally {
      setIsSaving(false);
    }
  }

  if (businessLoading || !business) return <Skeleton className="m-5 h-96 rounded-2xl" />;

  return (
    <div className="px-5 pt-3 md:px-0 md:pt-0">
      <div className="mb-3 -ml-3 flex items-center">
        <Link href="/receipts" aria-label="Back to receipts" className="flex h-12 w-12 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <ArrowLeft className="h-6 w-6" />
        </Link>
        <h1 className="text-xl font-semibold">New receipt</h1>
      </div>
      {error && <p role="alert" className="mb-4 rounded-xl bg-destructive-soft p-3 text-destructive">Couldn&apos;t save the receipt. Try again.</p>}
      <ReceiptForm currency={business.currency} taxPercentage={business.taxPercentage} products={products} customers={customers}
        onSubmit={handleSubmit} isPending={isSaving} />
    </div>
  );
}
