'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { NAV_ITEMS, isFocusScreen } from './navItems';

export function BottomNav() {
  const pathname = usePathname();
  if (isFocusScreen(pathname)) return null;

  return (
    <nav aria-label="Main" className="safe-bottom fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-card md:hidden">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const isActive = pathname.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={isActive ? 'page' : undefined}
            className={cn(
              'flex flex-1 flex-col items-center gap-1 pt-2.5 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
              isActive ? 'text-primary' : 'text-muted-foreground'
            )}>
            <Icon className="h-5.5 w-5.5" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
