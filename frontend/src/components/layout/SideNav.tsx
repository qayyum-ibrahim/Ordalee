'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { buttonStyle } from '@/components/ui/button';
import { NAV_ITEMS } from './navItems';

export function SideNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="fixed inset-y-0 left-0 z-40 hidden w-56 flex-col gap-1 border-r border-border bg-card p-4 md:flex">
      <p className="px-3 pt-2 pb-5 text-xl font-bold text-primary">Ordalee</p>
      <Link href="/receipts/new" className={buttonStyle({ className: 'mb-4' })}>
        <Plus className="h-5 w-5" />New receipt
      </Link>
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const isActive = pathname.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={isActive ? 'page' : undefined}
            className={cn(
              'flex h-12 items-center gap-3 rounded-lg px-3 font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring',
              isActive ? 'bg-primary-soft text-primary' : 'text-muted-foreground hover:bg-muted'
            )}>
            <Icon className="h-5 w-5" />{label}
          </Link>
        );
      })}
    </nav>
  );
}
