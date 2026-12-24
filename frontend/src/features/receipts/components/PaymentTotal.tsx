import { FitMoney } from '@/components/ui/money';
import { cn } from '@/lib/utils';
import { formatMinor } from '@/lib/utils/money';
import { PaymentFilter, PaymentSummary } from '../api/receiptsApi';

const TITLE: Record<PaymentFilter, string> = {
  cash: 'Received in cash',
  transfer: 'Received by transfer',
  pos: 'Received by POS',
  other: 'Received another way',
  owed: 'Still to be paid',
};

interface PaymentTotalProps {
  payment: PaymentFilter;
  summary: PaymentSummary;
  currency: string;
  savedAt?: string; // Set when the numbers are a copy saved on the device
  waitingCount: number; // Sales on this device that the server doesn't have yet
}

export function PaymentTotal({ payment, summary, currency, savedAt, waitingCount }: PaymentTotalProps) {
  const { saleCount, amountMinor, debtsPaidMinor } = summary;
  return (
    <div className="mt-4">
      <div role="status" className={cn('rounded-2xl px-4 py-3.5', payment === 'owed' ? 'bg-warning-soft text-warning' : 'bg-primary text-primary-foreground')}>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm">{TITLE[payment]}</p>
          <p className="shrink-0 text-sm font-semibold">{saleCount} sale{saleCount === 1 ? '' : 's'}</p>
        </div>
        <FitMoney minor={amountMinor} currency={currency} maxRem={1.75} />
        {debtsPaidMinor > 0 && (
          <div className="mt-2 border-t border-white/25 pt-2 text-sm">
            <p>+ {formatMinor(debtsPaidMinor, currency)} from old debts</p>
            <p className="font-semibold">= {formatMinor(amountMinor + debtsPaidMinor, currency)} in total</p>
          </div>
        )}
      </div>
      {savedAt && (
        <p className="mt-2 text-sm text-muted-foreground">
          Saved on {new Date(savedAt).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}. Newer sales may be missing.
        </p>
      )}
      {waitingCount > 0 && (
        <p className="mt-2 text-sm text-warning">{waitingCount} sale{waitingCount === 1 ? '' : 's'} waiting to sync, not counted here yet.</p>
      )}
    </div>
  );
}
