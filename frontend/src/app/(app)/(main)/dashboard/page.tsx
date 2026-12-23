'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Minus, Plus } from 'lucide-react';
import { ChipGroup } from '@/components/ui/chip';
import { ResultBreakdown } from '@/features/profit/components/ResultBreakdown';
import { useResultChanges } from '@/features/profit/hooks/useResultChanges';
import { buildResult, Period, readVerdict } from '@/features/profit/utils/result';
import { cn } from '@/lib/utils';
import { Hero } from '@/components/layout/Hero';
import { buttonStyle } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LoadError } from '@/components/ui/load-error';
import { FitMoney, Money } from '@/components/ui/money';
import { Skeleton } from '@/components/ui/skeleton';
import { InstallCard } from '@/features/install/InstallCard';
import { useCustomers } from '@/features/customers/hooks/useCustomers';
import { totalOwed } from '@/features/customers/utils/customers';
import { useMyBusiness } from '@/features/business/hooks/useMyBusiness';
import { useDashboardStats } from '@/features/dashboard/hooks/useDashboardStats';
import { pendingToReceipt } from '@/features/receipts/offline/pendingToReceipt';
import { usePendingReceipts } from '@/features/receipts/offline/usePendingReceipts';
import { deviceReceiptLink, receiptLink } from '@/features/receipts/utils/receiptLinks';
import { ReceiptRow } from '@/features/receipts/components/ReceiptRow';

function formatSavedAt(iso: string): string {
  return new Date(iso).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

const PERIODS: { value: Period; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
];

// On the blue hero. The word next to it says the same.
const DOT = { profit: 'bg-[#7FE0B5]', loss: 'bg-dot' };

export default function DashboardPage() {
  const [period, setPeriod] = useState<Period>('today');
  const { data: business } = useMyBusiness();
  const { data: stats, isError, refetch } = useDashboardStats(business?._id);

  const changes = useResultChanges(business?._id);
  const pending = usePendingReceipts(business?._id);
  const { customers } = useCustomers(business?._id);
  const owedMinor = totalOwed(customers);

  if (!business) return null;

  const result = buildResult(stats, changes, period);
  const verdict = readVerdict(result);
  const isReady = !!stats || changes.length > 0;
  const pendingRows = pending.map((p) => (
    <ReceiptRow key={p.clientReceiptId} receipt={pendingToReceipt(p, business)} currency={business.currency}
      href={deviceReceiptLink(p.clientReceiptId)} syncStatus={p.syncStatus === 'failed' ? 'failed' : 'waiting'} />
  ));

  return (
    <div className="md:grid md:grid-cols-2 md:items-start md:gap-8">
      <div>
        <Hero className="pb-24">
          <h1 className="mb-4 text-[1.625rem] leading-8 font-bold break-words">{business.name}</h1>
          <div className="text-foreground"><ChipGroup label="Period" options={PERIODS} value={period} onChange={setPeriod} /></div>
          {isReady ? (
            <>
              <p className="label-caps mt-5 flex items-center gap-2">
                {verdict.kind in DOT && <span aria-hidden="true" className={cn('h-2 w-2 rounded-full', DOT[verdict.kind as keyof typeof DOT])} />}
                {verdict.label}
              </p>
              <FitMoney minor={verdict.minor} currency={business.currency} maxRem={2.5} />
              <p className="mt-1 text-sm">{result.saleCount} sale{result.saleCount === 1 ? '' : 's'}</p>
            </>
          ) : isError ? (
            <p className="mt-5">Not available right now</p>
          ) : (
            <Skeleton className="mt-5 h-20 w-52 bg-white/20" />
          )}
        </Hero>

        {isReady && (
          <Card elevation="lift" className="relative mx-5 -mt-14 px-4 py-3">
            <ResultBreakdown result={result} verdict={verdict} currency={business.currency} />
            {stats?.savedAt && <p className="mt-2 text-sm text-muted-foreground">Last updated {formatSavedAt(stats.savedAt)}. Sales from your other devices may be missing.</p>}
          </Card>
        )}

        <div className={cn('grid grid-cols-2 gap-3 px-5 pt-4', !isReady && 'relative -mt-14')}>
          <Link href="/receipts/new" className={buttonStyle({ className: 'px-2' })}><Plus className="h-5 w-5" />Record sale</Link>
          <Link href="/expenses?add=1" className={buttonStyle({ variant: 'outline', className: 'px-2' })}><Minus className="h-5 w-5" />Add expense</Link>
        </div>
        {owedMinor > 0 && (
          <Link href="/customers" className="mx-5 mt-4 flex items-center justify-between gap-3 rounded-2xl bg-warning-soft px-5 py-3.5 text-warning outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span><span className="block font-semibold">Owed to you</span><span className="block text-sm">Part of your sales not paid yet</span></span>
            <Money minor={owedMinor} currency={business.currency} className="text-lg" />
          </Link>
        )}
        <InstallCard className="px-5 pt-5" />
      </div>

      <section className="px-5 pt-6 md:px-0 md:pt-0">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent sales</h2>
          <Link href="/receipts" className="flex h-12 items-center font-semibold text-primary">See all</Link>
        </div>
        {stats ? (
          stats.recentReceipts.length === 0 && pending.length === 0 ? (
            <Card className="p-6 text-center">
              <p className="text-muted-foreground">Your sales will show here.</p>
              <Link href="/receipts/new" className={buttonStyle({ variant: 'outline', className: 'mt-4 w-full' })}>Record your first sale</Link>
            </Card>
          ) : (
            <Card className="px-4">
              <ul>
                {pendingRows}
                {stats.recentReceipts.map((receipt) => (
                  <ReceiptRow key={receipt._id} receipt={receipt} currency={business.currency} href={receiptLink(receipt._id)} />
                ))}
              </ul>
            </Card>
          )
        ) : isError ? (
          <div className="space-y-4">
            {pending.length > 0 && <Card className="px-4"><ul>{pendingRows}</ul></Card>}
            <LoadError message="We couldn't load your sales." onRetry={() => void refetch()} />
          </div>
        ) : (
          <Skeleton className="h-56 rounded-2xl" />
        )}
      </section>
    </div>
  );
}
