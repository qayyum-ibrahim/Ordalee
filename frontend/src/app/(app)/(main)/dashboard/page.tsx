'use client';

import Link from 'next/link';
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
import { startOfBusinessDay } from '@/lib/utils/businessTime';
import { pendingToReceipt } from '@/features/receipts/offline/pendingToReceipt';
import { usePendingReceipts } from '@/features/receipts/offline/usePendingReceipts';
import { deviceReceiptLink, receiptLink } from '@/features/receipts/utils/receiptLinks';
import { ReceiptRow } from '@/features/receipts/components/ReceiptRow';

function formatSavedAt(iso: string): string {
  return new Date(iso).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

export default function DashboardPage() {
  const { data: business } = useMyBusiness();
  const { data: stats, isError, refetch } = useDashboardStats(business?._id);

  const pending = usePendingReceipts(business?._id);
  const { customers } = useCustomers(business?._id);
  const owedMinor = totalOwed(customers);

  if (!business) return null;

  // An old copy must not be shown as today's number.
  const isOldDay = !!stats?.savedAt && startOfBusinessDay(new Date(stats.savedAt)).getTime() !== startOfBusinessDay(new Date()).getTime();
  const savedDay = isOldDay ? new Date(stats!.savedAt!).toLocaleDateString('en-NG', { day: 'numeric', month: 'long' }) : null;
  const pendingRows = pending.map((p) => (
    <ReceiptRow key={p.clientReceiptId} receipt={pendingToReceipt(p, business)} currency={business.currency}
      href={deviceReceiptLink(p.clientReceiptId)} syncStatus={p.syncStatus === 'failed' ? 'failed' : 'waiting'} />
  ));

  return (
    <div className="md:grid md:grid-cols-2 md:items-start md:gap-8">
      <div>
        <Hero className="pb-24">
          <h1 className="text-[1.625rem] leading-8 font-bold break-words">{business.name}</h1>
          <p className="label-caps mt-6">{savedDay ? `Sales on ${savedDay}` : 'Today\u2019s sales'}</p>
          {stats ? (
            <>
              <FitMoney minor={stats.todayRevenueMinor} currency={business.currency} maxRem={2.5} />
              <p className="mt-1 text-sm">{stats.todayReceiptCount} receipt{stats.todayReceiptCount === 1 ? '' : 's'}{savedDay ? '' : ' today'}</p>
              {stats.savedAt && <p className="mt-1 text-sm">Last updated {formatSavedAt(stats.savedAt)}. New receipts are added after they sync.</p>}
            </>
          ) : isError ? (
            <p className="mt-2">Not available right now</p>
          ) : (
            <Skeleton className="mt-2 h-16 w-52 bg-white/20" />
          )}
        </Hero>

        {!(isError && !stats) && (
          <Card elevation="lift" className="relative mx-5 -mt-14 grid grid-cols-2 gap-2 p-2">
            <div className="px-3 py-3">
              <p className="label-caps text-muted-foreground">This week</p>
              {stats ? <FitMoney minor={stats.weekRevenueMinor} currency={business.currency} maxRem={1.125} className="font-semibold" />
                : <Skeleton className="mt-1 h-5" />}
            </div>
            <div className="rounded-xl bg-panel px-3 py-3">
              <p className="label-caps text-muted-foreground">This month</p>
              {stats ? <FitMoney minor={stats.monthRevenueMinor} currency={business.currency} maxRem={1.125} className="font-semibold" />
                : <Skeleton className="mt-1 h-5" />}
            </div>
          </Card>
        )}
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
          <h2 className="text-lg font-semibold">Recent receipts</h2>
          <Link href="/receipts" className="flex h-12 items-center font-semibold text-primary">See all</Link>
        </div>
        {stats ? (
          stats.recentReceipts.length === 0 && pending.length === 0 ? (
            <Card className="p-6 text-center">
              <p className="text-muted-foreground">Your receipts will show here.</p>
              <Link href="/receipts/new" className={buttonStyle({ variant: 'outline', className: 'mt-4 w-full' })}>Make your first receipt</Link>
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
