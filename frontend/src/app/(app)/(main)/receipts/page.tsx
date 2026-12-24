'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useMyBusiness } from '@/features/business/hooks/useMyBusiness';
import { PaymentTotal } from '@/features/receipts/components/PaymentTotal';
import { listReceiptsRequest, PaymentFilter, Receipt } from '@/features/receipts/api/receiptsApi';
import { usePendingReceipts } from '@/features/receipts/offline/usePendingReceipts';
import { ReceiptRow } from '@/features/receipts/components/ReceiptRow';
import { deviceReceiptLink, receiptLink } from '@/features/receipts/utils/receiptLinks';
import { pendingToReceipt } from '@/features/receipts/offline/pendingToReceipt';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ChipGroup } from '@/components/ui/chip';
import { DateInput } from '@/components/ui/date-input';
import { Label } from '@/components/ui/label';
import { LoadError } from '@/components/ui/load-error';
import { Skeleton } from '@/components/ui/skeleton';
import { startOfBusinessDay, startOfBusinessWeek, startOfBusinessMonth } from '@/lib/utils/businessTime';

type PaymentChoice = 'all' | PaymentFilter;

const PAYMENTS: { value: PaymentChoice; label: string }[] = [
  { value: 'all', label: 'All payments' },
  { value: 'cash', label: 'Cash' },
  { value: 'transfer', label: 'Transfer' },
  { value: 'pos', label: 'POS' },
  { value: 'owed', label: 'Not fully paid' },
  { value: 'other', label: 'Other' },
];

type FilterPreset = 'all' | 'today' | 'week' | 'month' | 'custom';

const PRESETS: { value: FilterPreset; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
  { value: 'custom', label: 'Custom' },
];

const DAY_MS = 24 * 60 * 60 * 1000;

function dayLabel(iso: string): string {
  const day = startOfBusinessDay(new Date(iso)).getTime();
  const today = startOfBusinessDay(new Date()).getTime();
  if (day === today) return 'Today';
  if (day === today - DAY_MS) return 'Yesterday';
  const isThisYear = new Date(iso).getFullYear() === new Date().getFullYear();
  return new Date(iso).toLocaleDateString('en-NG', {
    day: 'numeric', month: 'long', year: isThisYear ? undefined : 'numeric', timeZone: 'Africa/Lagos',
  });
}

// The server already sorts by date, so one pass is enough.
function groupByDay(receipts: Receipt[]): { label: string; receipts: Receipt[] }[] {
  const groups: { label: string; receipts: Receipt[] }[] = [];
  for (const receipt of receipts) {
    const label = dayLabel(receipt.clientCreatedAt);
    const last = groups[groups.length - 1];
    if (last?.label === label) last.receipts.push(receipt);
    else groups.push({ label, receipts: [receipt] });
  }
  return groups;
}

// A day as a date box wants it, e.g. 2026-12-22.
function dayValue(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * DAY_MS).toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' });
}

function dateRange(preset: FilterPreset, fromDay: string, toDay: string): { from?: string; to?: string } {
  const now = new Date();
  if (preset === 'today') return { from: startOfBusinessDay(now).toISOString() };
  if (preset === 'week') return { from: startOfBusinessWeek(now).toISOString() };
  if (preset === 'month') return { from: startOfBusinessMonth(now).toISOString() };
  if (preset === 'all') return {};

  // Either box can be empty, and the two days can be picked in any order.
  const [first, last] = fromDay && toDay && fromDay > toDay ? [toDay, fromDay] : [fromDay, toDay];
  return {
    from: first ? startOfBusinessDay(new Date(first)).toISOString() : undefined,
    // Up to the last moment of the last day.
    to: last ? new Date(startOfBusinessDay(new Date(last)).getTime() + DAY_MS - 1).toISOString() : undefined,
  };
}

function SalesList() {
  const startsMissing = useSearchParams().get('missing') === '1';
  const { data: business } = useMyBusiness();
  const [search, setSearch] = useState('');
  const [preset, setPreset] = useState<FilterPreset>('all');
  const [fromDay, setFromDay] = useState(() => dayValue(6)); // The last 7 days
  const [toDay, setToDay] = useState(() => dayValue(0));
  const [payment, setPayment] = useState<PaymentChoice>('all');
  const [isMissingOnly, setIsMissingOnly] = useState(startsMissing);
  const [page, setPage] = useState(1);
  const pending = usePendingReceipts(business?._id);

  const { from, to } = dateRange(preset, fromDay, toDay);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['receipts', business?._id, { search, from, to, page, isMissingOnly, payment }],
    queryFn: () => listReceiptsRequest(business!._id, { search: search || undefined, from, to, missingCost: isMissingOnly ? 1 : undefined, payment: payment === 'all' ? undefined : payment, page, limit: 20 }),
    enabled: !!business,
  });

  if (!business) return null;

  // Pending receipts only surface on the default, unfiltered first page —
  // they're a temporary local overlay, not part of the server's paginated
  // result set, so mixing them into a filtered or paged view would make
  // the counts lie. They vanish on their own once synced.
  const showPending = preset === 'all' && !search && !isMissingOnly && payment === 'all' && page === 1;
  const visiblePending = showPending ? pending : [];
  const receipts = data?.receipts ?? [];
  // An older server ignores the payment filter. Its list would be wrong.
  const isNotReady = payment !== 'all' && !!data && !data.paymentSummary;

  return (
    <div className="px-5 pt-6 md:px-0 md:pt-0">
      <h1 className="mb-4 text-[1.625rem] leading-8 font-bold">Sales</h1>

      <div className="relative mb-3">
        <Search className="absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" aria-label="Search sales" className="pl-11" placeholder="Customer or receipt number" value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      </div>

      {isMissingOnly && (
        <div className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-warning-soft py-1 pr-1 pl-4 text-sm text-warning">
          <span>Sales with a cost missing. Open one to add it.</span>
          <Button variant="ghost" className="shrink-0 px-3 text-sm" onClick={() => { setIsMissingOnly(false); setPage(1); }}>Show all</Button>
        </div>
      )}

      <ChipGroup label="Date" options={PRESETS} value={preset} scroll onChange={(value) => { setPreset(value); setPage(1); }} />

      {preset === 'custom' && (
        <div className="mt-3 grid gap-3 min-[350px]:grid-cols-2">
          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="fromDay">From</Label>
            <DateInput id="fromDay" max={dayValue(0)} value={fromDay} onChange={(e) => { setFromDay(e.target.value); setPage(1); }} />
          </div>
          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="toDay">To</Label>
            <DateInput id="toDay" max={dayValue(0)} value={toDay} onChange={(e) => { setToDay(e.target.value); setPage(1); }} />
          </div>
        </div>
      )}

      <h2 className="mt-3 mb-1 text-sm font-medium text-muted-foreground">Payment</h2>
      <ChipGroup label="Payment" options={PAYMENTS} value={payment} scroll onChange={(value) => { setPayment(value); setPage(1); }} />

      {payment !== 'all' && data?.paymentSummary && (
        <PaymentTotal payment={payment} summary={data.paymentSummary} currency={business.currency} savedAt={data.savedAt} waitingCount={pending.length} />
      )}

      <div className="mt-5 space-y-5">
        {visiblePending.length > 0 && (
          <section>
            <h2 className="label-caps mb-2 text-muted-foreground">On this device</h2>
            <Card className="px-4">
              <ul>
                {visiblePending.map((p) => (
                  <ReceiptRow key={p.clientReceiptId} receipt={pendingToReceipt(p, business)} currency={business.currency}
                    href={deviceReceiptLink(p.clientReceiptId)} syncStatus={p.syncStatus === 'failed' ? 'failed' : 'waiting'} />
                ))}
              </ul>
            </Card>
          </section>
        )}

        {isLoading ? (
          <Skeleton className="h-96 rounded-2xl" />
        ) : isError && !data ? (
          <LoadError message="We couldn't load your sales." onRetry={() => void refetch()} />
        ) : isNotReady ? (
          <LoadError message="This filter is not ready yet. Try again in a few minutes." onRetry={() => void refetch()} />
        ) : receipts.length === 0 && visiblePending.length === 0 ? (
          <Card className="p-6 text-center text-muted-foreground">
            {payment !== 'all' ? (payment === 'owed' ? 'No unpaid sales here.' : 'No sales paid this way here.') : search ? 'No sales match this search.' : preset !== 'all' ? 'No sales on these dates.' : isMissingOnly ? 'No sale is missing a cost.' : 'Your sales will show here.'}
          </Card>
        ) : (
          groupByDay(receipts).map((group) => (
            <section key={group.label}>
              <h2 className="label-caps mb-2 text-muted-foreground">{group.label}</h2>
              <Card className="px-4">
                <ul>
                  {group.receipts.map((receipt) => (
                    <ReceiptRow key={receipt._id} receipt={receipt} currency={business.currency} href={receiptLink(receipt._id)}
                      showPaid={payment !== 'all' && payment !== 'owed'} />
                  ))}
                </ul>
              </Card>
            </section>
          ))
        )}

        {data && !isNotReady && data.total > data.limit && (
          <div className="flex items-center justify-between gap-3">
            <Button variant="outline" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <span className="text-sm text-muted-foreground">Page {page} of {Math.ceil(data.total / data.limit)}</span>
            <Button variant="outline" disabled={page * data.limit >= data.total} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SalesListPage() {
  return (
    <Suspense fallback={<Skeleton className="m-5 h-96 rounded-2xl" />}>
      <SalesList />
    </Suspense>
  );
}
