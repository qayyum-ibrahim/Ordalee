import { House, Package, ReceiptText, Settings, Users } from 'lucide-react';

export const NAV_ITEMS = [
  { href: '/dashboard', label: 'Home', icon: House },
  { href: '/receipts', label: 'Sales', icon: ReceiptText },
  { href: '/customers', label: 'Customers', icon: Users },
  { href: '/products', label: 'Products', icon: Package },
  { href: '/settings', label: 'Settings', icon: Settings },
];

// Expenses, a new sale, a single sale or a single customer takes the whole phone screen. Those
// screens have their own back button and main action.
export function isFocusScreen(pathname: string): boolean {
  return pathname === '/expenses' || pathname.startsWith('/receipts/') || pathname.startsWith('/customers/');
}
