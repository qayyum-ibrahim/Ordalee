'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Download, RotateCcw, Share2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Hero } from '@/components/layout/Hero';
import { Button, buttonStyle } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { FitMoney, Money } from '@/components/ui/money';
import { customerKey, customerLink } from '@/features/customers/utils/customers';
import { SaleProfit } from '@/features/profit/components/SaleProfit';
import { Business } from '@/features/business/api/businessApi';
import { cn } from '@/lib/utils';
import { formatMinor } from '@/lib/utils/money';
import { Receipt, voidReceiptRequest, restoreReceiptRequest } from '../api/receiptsApi';
import { useShareReceipt } from '../hooks/useShareReceipt';
import { PAYMENT_LABEL } from '../utils/paymentMethods';

interface ReceiptSummaryCardProps {
  receipt: Receipt;
  business: Business;
  // Set while the receipt is only on this device.
  syncStatus?: 'waiting' | 'failed';
}

const STATUS = {
  saved: { label: 'Saved', dot: 'bg-[#7FE0B5]' },
  waiting: { label: 'Waiting to sync', dot: 'bg-[#F6C26B]' },
  failed: { label: 'Sync failed', dot: 'bg-dot' },
  void: { label: 'Voided', dot: 'bg-dot' },
};

export function ReceiptSummaryCard({ receipt, business, syncStatus }: ReceiptSummaryCardProps) {
  const { isGenerating, downloadPdf, shareToWhatsApp } = useShareReceipt();
  const queryClient = useQueryClient();
  const [confirmingVoid, setConfirmingVoid] = useState(false);
  const isVoid = receipt.status === 'void';
  const status = STATUS[isVoid ? 'void' : syncStatus ?? 'saved'];
  const { currency } = business;
  const creditMinor = receipt.creditMinor ?? 0;
  const owedMinor = receipt.owedMinor ?? 0;
  const paidMinor = receipt.totalMinor - owedMinor;

  function invalidateAfterStatusChange(updated: Receipt) {
    queryClient.setQueryData(['receipt', business._id, receipt._id], updated);
    queryClient.setQueryData(['receipt', 'by-client-id', business._id, receipt.clientReceiptId], updated);
    queryClient.invalidateQueries({ queryKey: ['receipts', business._id] });
    queryClient.invalidateQueries({ queryKey: ['dashboard', business._id] });
    queryClient.invalidateQueries({ queryKey: ['customers', business._id] });
    queryClient.invalidateQueries({ queryKey: ['customer', business._id] });
  }

  const voidMutation = useMutation({
    mutationFn: () => voidReceiptRequest(business._id, receipt._id),
    onSuccess: (updated) => { invalidateAfterStatusChange(updated); toast.success('Sale voided.'); },
    onError: () => toast.error("Couldn't void the sale. Try again."),
  });
  const restoreMutation = useMutation({
    mutationFn: () => restoreReceiptRequest(business._id, receipt._id),
    onSuccess: (updated) => { invalidateAfterStatusChange(updated); toast.success('Sale restored.'); },
    onError: () => toast.error("Couldn't restore the sale. Try again."),
  });

  return (
    <div className="mx-auto max-w-lg">
      <Hero>
        <Link href="/receipts" aria-label="Back to sales" className="-mt-2 -ml-3 flex h-12 w-12 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white">
          <ArrowLeft className="h-6 w-6" />
        </Link>
        <p className="mt-1 inline-flex items-center gap-2 rounded-full bg-primary-strong px-3 py-1 text-sm font-semibold">
          <span aria-hidden="true" className={cn('h-2 w-2 rounded-full', status.dot)} />{status.label}
        </p>
        <h1 className="mt-2 text-[1.625rem] leading-8 font-bold break-words">{receipt.customerName || 'Walk-in customer'}</h1>
        <p className="text-sm tracking-wide">{receipt.receiptNumber}</p>
      </Hero>

      <div className="relative mx-5 -mt-14 drop-shadow-[0_8px_16px_rgba(40,62,120,0.1)]">
        <div className="torn-edge rounded-t-2xl bg-card p-2 pb-7">
          <div className="grid grid-cols-[2fr_3fr] gap-2">
            <div className="px-3 py-3">
              <p className="label-caps text-muted-foreground">Paid by</p>
              <p className="mt-1 font-semibold">{creditMinor > 0 && paidMinor === 0 ? 'Not paid yet' : PAYMENT_LABEL[receipt.paymentMethod]}</p>
              <p className="text-sm text-muted-foreground">
                {new Date(receipt.clientCreatedAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
            </div>
            <div className="rounded-xl bg-panel px-3 py-3">
              <p className="label-caps mb-1 text-muted-foreground">Total</p>
              <FitMoney minor={receipt.totalMinor} currency={currency} maxRem={1.625} className={cn(isVoid && 'text-muted-foreground line-through')} />
            </div>
          </div>

          <div className="px-3">
            <div className="label-caps mt-4 mb-1 flex justify-between text-muted-foreground"><span>Item</span><span>Total</span></div>
            <ul>
              {receipt.items.map((item, i) => (
                <li key={i} className="flex justify-between gap-3 py-2">
                  <span className="min-w-0 break-words">
                    <span className="block font-semibold">{item.name}</span>
                    <span className="block text-sm text-muted-foreground">{item.quantity} × {formatMinor(item.unitPriceMinor, currency)}</span>
                  </span>
                  <Money minor={item.subtotalMinor} currency={currency} />
                </li>
              ))}
            </ul>

            {(receipt.discountAmountMinor > 0 || receipt.taxAmountMinor > 0) && (
              <dl className="mt-2 space-y-1 border-t border-border pt-3 text-muted-foreground">
                <div className="flex justify-between"><dt>Subtotal</dt><dd><Money minor={receipt.subtotalMinor} currency={currency} className="font-medium" /></dd></div>
                {receipt.discountAmountMinor > 0 && (
                  <div className="flex justify-between"><dt>Discount</dt><dd>−<Money minor={receipt.discountAmountMinor} currency={currency} className="font-medium" /></dd></div>
                )}
                {receipt.taxAmountMinor > 0 && (
                  <div className="flex justify-between"><dt>Tax ({receipt.taxPercentage}%)</dt><dd><Money minor={receipt.taxAmountMinor} currency={currency} className="font-medium" /></dd></div>
                )}
              </dl>
            )}

            {creditMinor > 0 && !isVoid && (
              <dl className="mt-3 space-y-1 border-t border-border pt-3">
                <div className="flex justify-between text-muted-foreground"><dt>Paid</dt><dd><Money minor={paidMinor} currency={currency} className="font-medium" /></dd></div>
                <div className={cn('flex justify-between font-semibold', owedMinor > 0 ? 'text-warning' : 'text-success')}>
                  <dt>{owedMinor > 0 ? 'Balance to pay' : 'Balance cleared'}</dt><dd><Money minor={owedMinor} currency={currency} /></dd>
                </div>
              </dl>
            )}

            {receipt.notes && (
              <div className="mt-3 border-t border-border pt-3">
                <p className="label-caps text-muted-foreground">Notes</p>
                <p className="mt-1 text-sm break-words whitespace-pre-line text-muted-foreground">{receipt.notes}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-2.5 px-5 pt-5">
        {syncStatus === 'failed' && (
          <p className="rounded-xl bg-warning-soft p-3 text-sm text-warning">
            This sale is safe on this device. We will try again when you next open the app or your internet comes back.
          </p>
        )}
        <Button className="w-full" disabled={isGenerating} onClick={() => shareToWhatsApp(receipt, business)}>
          <Share2 className="h-5 w-5" />{isGenerating ? 'Preparing…' : 'Share receipt on WhatsApp'}
        </Button>
        <Button variant="outline" className="w-full" disabled={isGenerating} onClick={() => downloadPdf(receipt, business)}>
          <Download className="h-5 w-5" />Download PDF
        </Button>
        {!isVoid && <SaleProfit receipt={receipt} currency={currency} canEdit={!syncStatus} onSaved={invalidateAfterStatusChange} />}
        {creditMinor > 0 && !isVoid && (
          <Link href={customerLink({ id: receipt.customerId, key: customerKey(receipt.customerName ?? '', receipt.customerPhone ?? '') })}
            className={buttonStyle({ variant: 'outline', className: 'w-full' })}>
            <Users className="h-5 w-5" />See what they owe
          </Link>
        )}
        {!syncStatus && (isVoid ? (
          <Button variant="ghost" className="w-full" disabled={restoreMutation.isPending} onClick={() => restoreMutation.mutate()}>
            <RotateCcw className="h-5 w-5" />{restoreMutation.isPending ? 'Restoring…' : 'Restore sale'}
          </Button>
        ) : (
          <Button variant="destructive" className="w-full" disabled={voidMutation.isPending} onClick={() => setConfirmingVoid(true)}>
            {voidMutation.isPending ? 'Voiding…' : 'Void sale'}
          </Button>
        ))}
      </div>

      <ConfirmDialog
        open={confirmingVoid}
        onOpenChange={setConfirmingVoid}
        title="Void this sale?"
        description={`${receipt.receiptNumber} will be removed from your sales and profit${creditMinor > 0 ? ', and this debt from what the customer owes' : ''}. It stays on record and you can restore it any time.`}
        confirmLabel="Void sale"
        cancelLabel="Keep sale"
        destructive
        onConfirm={() => { setConfirmingVoid(false); voidMutation.mutate(); }}
      />
    </div>
  );
}
