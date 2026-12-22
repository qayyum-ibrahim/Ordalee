'use client';

import Link from 'next/link';
import { Hero } from '@/components/layout/Hero';
import { buttonStyle } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LoadError } from '@/components/ui/load-error';
import { FitMoney } from '@/components/ui/money';
import { Skeleton } from '@/components/ui/skeleton';
import { useMyBusiness } from '@/features/business/hooks/useMyBusiness';
import { useDashboardStats } from '@/features/dashboard/hooks/useDashboardStats';
import { ReceiptRow } from '@/features/receipts/components/ReceiptRow';

export default function DashboardPage() {
  const { data: business } = useMyBusiness();
  const { data: stats, isError, refetch } = useDashboardStats(business?._id);

  if (!business) return null;

  return (
    <div className="md:grid md:grid-cols-2 md:items-start md:gap-8">
      <div>
        <Hero className="pb-24">
          <h1 className="text-[1.625rem] leading-8 font-bold break-words">{business.name}</h1>
          <p className="label-caps mt-6">Today&apos;s sales</p>
          {stats ? (
            <>
              <FitMoney minor={stats.todayRevenueMinor} currency={business.currency} maxRem={2.5} />
              <p className="mt-1 text-sm">{stats.todayReceiptCount} receipt{stats.todayReceiptCount === 1 ? '' : 's'} today</p>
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
      </div>

      <section className="px-5 pt-6 md:px-0 md:pt-0">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent receipts</h2>
          <Link href="/receipts" className="flex h-12 items-center font-semibold text-primary">See all</Link>
        </div>
        {stats ? (
          stats.recentReceipts.length === 0 ? (
            <Card className="p-6 text-center">
              <p className="text-muted-foreground">Your receipts will show here.</p>
              <Link href="/receipts/new" className={buttonStyle({ variant: 'outline', className: 'mt-4 w-full' })}>Make your first receipt</Link>
            </Card>
          ) : (
            <Card className="px-4">
              <ul>
                {stats.recentReceipts.map((receipt) => (
                  <ReceiptRow key={receipt._id} receipt={receipt} currency={business.currency} href={`/receipts/${receipt._id}`} />
                ))}
              </ul>
            </Card>
          )
        ) : isError ? (
          <LoadError message="We couldn't load your sales." onRetry={() => void refetch()} />
        ) : (
          <Skeleton className="h-56 rounded-2xl" />
        )}
      </section>
    </div>
  );
}
