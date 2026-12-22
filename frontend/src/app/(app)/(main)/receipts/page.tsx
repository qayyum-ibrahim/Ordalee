'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useMyBusiness } from '@/features/business/hooks/useMyBusiness';
import { listReceiptsRequest, Receipt } from '@/features/receipts/api/receiptsApi';
import { usePendingReceipts } from '@/features/receipts/offline/usePendingReceipts';
import { ReceiptRow } from '@/features/receipts/components/ReceiptRow';
import { deviceReceiptLink, receiptLink } from '@/features/receipts/utils/receiptLinks';
import { pendingToReceipt } from '@/features/receipts/offline/pendingToReceipt';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ChipGroup } from '@/components/ui/chip';
import { LoadError } from '@/components/ui/load-error';
import { Skeleton } from '@/components/ui/skeleton';
import { startOfBusinessDay, startOfBusinessWeek, startOfBusinessMonth } from '@/lib/utils/businessTime';

type FilterPreset = 'all' | 'today' | 'week' | 'month' | 'custom';

const PRESETS: { value: FilterPreset; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
  { value: 'custom', label: 'Custom' },
];

function dayLabel(iso: string): string {
  const day = startOfBusinessDay(new Date(iso)).getTime();
  const today = startOfBusinessDay(new Date()).getTime();
  if (day === today) return 'Today';
  if (day === today - 24 * 60 * 60 * 1000) return 'Yesterday';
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

export default function ReceiptsListPage() {
  const { data: business } = useMyBusiness();
  const [search, setSearch] = useState('');
  const [preset, setPreset] = useState<FilterPreset>('all');
  const [customDate, setCustomDate] = useState('');
  const [page, setPage] = useState(1);
  const pending = usePendingReceipts(business?._id);

  const from = (() => {
    const now = new Date();
    if (preset === 'today') return startOfBusinessDay(now).toISOString();
    if (preset === 'week') return startOfBusinessWeek(now).toISOString();
    if (preset === 'month') return startOfBusinessMonth(now).toISOString();
    if (preset === 'custom' && customDate) return startOfBusinessDay(new Date(customDate)).toISOString();
    return undefined;
  })();

  const to = preset === 'custom' && customDate
    ? new Date(startOfBusinessDay(new Date(customDate)).getTime() + 24 * 60 * 60 * 1000).toISOString()
    : undefined;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['receipts', business?._id, { search, from, to, page }],
    queryFn: () => listReceiptsRequest(business!._id, { search: search || undefined, from, to, page, limit: 20 }),
    enabled: !!business,
  });

  if (!business) return null;

  // Pending receipts only surface on the default, unfiltered first page —
  // they're a temporary local overlay, not part of the server's paginated
  // result set, so mixing them into a filtered or paged view would make
  // the counts lie. They vanish on their own once synced.
  const showPending = preset === 'all' && !search && page === 1;
  const visiblePending = showPending ? pending : [];
  const receipts = data?.receipts ?? [];
  const isFiltered = !!search || preset !== 'all';

  return (
    <div className="px-5 pt-6 md:px-0 md:pt-0">
      <h1 className="mb-4 text-[1.625rem] leading-8 font-bold">Receipts</h1>

      <div className="relative mb-3">
        <Search className="absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" aria-label="Search receipts" className="pl-11" placeholder="Customer or receipt number" value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      </div>

      <ChipGroup label="Date" options={PRESETS} value={preset} scroll onChange={(value) => { setPreset(value); setPage(1); }} />

      {preset === 'custom' && (
        <Input type="date" aria-label="Choose a date" className="mt-3" value={customDate}
          onChange={(e) => { setCustomDate(e.target.value); setPage(1); }} />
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
          <LoadError message="We couldn't load your receipts." onRetry={() => void refetch()} />
        ) : receipts.length === 0 && visiblePending.length === 0 ? (
          <Card className="p-6 text-center text-muted-foreground">
            {isFiltered ? 'No receipts match this search.' : 'Your receipts will show here.'}
          </Card>
        ) : (
          groupByDay(receipts).map((group) => (
            <section key={group.label}>
              <h2 className="label-caps mb-2 text-muted-foreground">{group.label}</h2>
              <Card className="px-4">
                <ul>
                  {group.receipts.map((receipt) => (
                    <ReceiptRow key={receipt._id} receipt={receipt} currency={business.currency} href={receiptLink(receipt._id)} />
                  ))}
                </ul>
              </Card>
            </section>
          ))
        )}

        {data && data.total > data.limit && (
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
