'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { Hero } from '@/components/layout/Hero';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { LoadError } from '@/components/ui/load-error';
import { FitMoney, Money } from '@/components/ui/money';
import { Skeleton } from '@/components/ui/skeleton';
import { useMyBusiness } from '@/features/business/hooks/useMyBusiness';
import { useCustomers } from '@/features/customers/hooks/useCustomers';
import { Customer, customerLink, totalOwed } from '@/features/customers/utils/customers';
import { searchKey } from '@/lib/utils/name';
import { formatPhone } from '@/lib/utils/phone';

function CustomerRows({ customers, currency }: { customers: Customer[]; currency: string }) {
  return (
    <Card className="px-4">
      <ul>
        {customers.map((customer) => (
          <li key={customer.id ?? customer.key} className="border-b border-border last:border-0">
            <Link href={customerLink(customer)} className="-mx-4 flex min-h-16 items-center justify-between gap-3 rounded-xl px-4 py-3 outline-none hover:bg-panel focus-visible:ring-2 focus-visible:ring-ring">
              <span className="min-w-0">
                <span className="block font-semibold wrap-anywhere">{customer.name}</span>
                {customer.phone && <span className="block text-sm text-muted-foreground">{formatPhone(customer.phone)}</span>}
              </span>
              {customer.owedMinor > 0 ? <Money minor={customer.owedMinor} currency={currency} /> : (
                <span className="shrink-0 text-right text-sm text-muted-foreground">
                  {customer.owedMinor < 0 ? <><Money minor={-customer.owedMinor} currency={currency} className="font-medium" /> in advance</> : 'Owes nothing'}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default function CustomersPage() {
  const { data: business } = useMyBusiness();
  const { customers, isLoading, isError, refetch } = useCustomers(business?._id);
  const [search, setSearch] = useState('');

  if (!business) return null;

  const wanted = searchKey(search);
  const digits = search.replace(/\D/g, '').replace(/^0/, '');
  const shown = customers.filter((customer) => searchKey(customer.name).includes(wanted) || (digits.length > 2 && customer.phone.includes(digits)));
  const owing = shown.filter((customer) => customer.owedMinor > 0);
  const others = shown.filter((customer) => customer.owedMinor <= 0);
  const owingCount = customers.filter((customer) => customer.owedMinor > 0).length;

  return (
    <div className="mx-auto max-w-2xl">
      <Hero className="pb-8">
        <h1 className="text-[1.625rem] leading-8 font-bold">Customers</h1>
        <p className="label-caps mt-5">Owed to you</p>
        <FitMoney minor={totalOwed(customers)} currency={business.currency} maxRem={2.5} />
        <p className="mt-1 text-sm">{owingCount === 0 ? 'Nobody owes you' : `${owingCount} ${owingCount === 1 ? 'person owes' : 'people owe'} you`}</p>
      </Hero>

      <div className="space-y-5 px-5 pt-5 md:px-0">
        {customers.length > 6 && (
          <div className="relative">
            <Search className="absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" aria-label="Search customers" placeholder="Name or phone number" className="pl-11" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        )}
        {owing.length > 0 && (
          <section>
            <h2 className="label-caps mb-2 text-muted-foreground">Owing</h2>
            <CustomerRows customers={owing} currency={business.currency} />
          </section>
        )}
        {others.length > 0 && (
          <section>
            <h2 className="label-caps mb-2 text-muted-foreground">Cleared</h2>
            <CustomerRows customers={others} currency={business.currency} />
          </section>
        )}
        {isError ? <LoadError message="We couldn't load your customers." onRetry={() => void refetch()} />
          : isLoading && customers.length === 0 ? <Skeleton className="h-56 rounded-2xl" />
          : customers.length === 0 ? (
            <Card className="p-6 text-center text-muted-foreground">When you sell on credit, the customer shows here. When you record a sale, choose Part paid or Not paid.</Card>
          ) : shown.length === 0 && <Card className="p-6 text-center text-muted-foreground">No customers match this search.</Card>}
      </div>
    </div>
  );
}
