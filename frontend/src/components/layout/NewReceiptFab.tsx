'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Plus } from 'lucide-react';
import { isFocusScreen } from './navItems';

export function NewReceiptFab() {
  const pathname = usePathname();
  // On Products, a plus button would look like "add product".
  if (isFocusScreen(pathname) || pathname.startsWith('/products')) return null;

  return (
    <Link href="/receipts/new" aria-label="New receipt"
      className="fab-safe-bottom fixed right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-(--shadow-lift) outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-95 md:hidden">
      <Plus className="h-6 w-6" />
    </Link>
  );
}
