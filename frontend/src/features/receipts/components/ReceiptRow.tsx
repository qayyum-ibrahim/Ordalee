import Link from 'next/link';
import { Money } from '@/components/ui/money';
import { formatMinor } from '@/lib/utils/money';
import { cn } from '@/lib/utils';
import { Receipt } from '../api/receiptsApi';
import { PAYMENT_LABEL } from '../utils/paymentMethods';

interface ReceiptRowProps {
  receipt: Receipt;
  currency: string;
  href: string;
  syncStatus?: 'waiting' | 'failed';
}

export function ReceiptRow({ receipt, currency, href, syncStatus }: ReceiptRowProps) {
  const isVoid = receipt.status === 'void';
  return (
    <li className="border-b border-border last:border-0">
      <Link href={href} className="-mx-4 flex items-center justify-between gap-3 rounded-xl px-4 py-3 outline-none hover:bg-panel focus-visible:ring-2 focus-visible:ring-ring">
        <span className="min-w-0">
          <span className={cn('block truncate font-semibold', isVoid && 'text-muted-foreground')}>
            {receipt.customerName || 'Walk-in customer'}
          </span>
          {syncStatus ? (
            <span className={cn('block text-sm font-medium', syncStatus === 'failed' ? 'text-destructive' : 'text-warning')}>
              <span aria-hidden="true">● </span>{syncStatus === 'failed' ? 'Sync failed' : 'Waiting to sync'}
            </span>
          ) : (
            <span className="block truncate text-sm text-muted-foreground">
              {isVoid ? `${receipt.receiptNumber} · Voided` : receipt.owedMinor ? (
                <span className="font-medium text-warning">Owes {formatMinor(receipt.owedMinor, currency)} · {receipt.receiptNumber}</span>
              ) : `${receipt.receiptNumber} · ${PAYMENT_LABEL[receipt.paymentMethod]}`}
            </span>
          )}
        </span>
        <Money minor={receipt.totalMinor} currency={currency} className={cn(isVoid && 'text-muted-foreground line-through')} />
      </Link>
    </li>
  );
}
