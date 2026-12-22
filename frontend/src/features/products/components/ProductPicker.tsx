'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Money } from '@/components/ui/money';
import { cn } from '@/lib/utils';
import { formatMinor } from '@/lib/utils/money';
import { ProductOption } from '../hooks/useProducts';
import { searchKey } from '../utils/productName';

const SHOWN_FIRST = 6;
const SHOWN_IN_SEARCH = 12;

interface ProductPickerProps {
  products: ProductOption[];
  currency: string;
  // How many of each product are on the receipt, by product key.
  quantities: Map<string, number>;
  onPick: (product: ProductOption) => void;
}

export function ProductPicker({ products, currency, quantities, onPick }: ProductPickerProps) {
  const [search, setSearch] = useState('');
  const wanted = searchKey(search);
  const shown = wanted
    ? products.filter((product) => searchKey(product.name).includes(wanted)).slice(0, SHOWN_IN_SEARCH)
    : products.slice(0, SHOWN_FIRST);

  function pick(product: ProductOption) {
    onPick(product);
    setSearch('');
  }

  return (
    <div>
      {products.length > SHOWN_FIRST && (
        <div className="relative mb-3">
          <Search className="absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" aria-label="Search your products" placeholder="Search your products" className="pl-11" value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault(); // Enter would save the receipt.
              if (wanted && shown[0]) pick(shown[0]);
            }} />
        </div>
      )}

      {shown.length === 0 ? (
        <p className="text-muted-foreground">No product with that name. You can type it as a new item below.</p>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {shown.map((product) => {
            const quantity = quantities.get(product.key) ?? 0;
            return (
              <button key={product.key} type="button" onClick={() => pick(product)}
                aria-label={`Add ${product.name}, ${formatMinor(product.priceMinor, currency)}${quantity ? `. ${quantity} on this receipt` : ''}`}
                className={cn(
                  'relative flex min-h-18 min-w-0 flex-col justify-between gap-1 rounded-xl border bg-card p-3 text-left transition active:scale-[0.98]',
                  'outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  quantity ? 'border-primary bg-primary-soft' : 'border-border hover:bg-panel'
                )}>
                <span className={cn('line-clamp-2 leading-5 font-semibold wrap-anywhere', quantity > 0 && 'pr-7')}>{product.name}</span>
                <Money minor={product.priceMinor} currency={currency} className="text-sm font-medium text-muted-foreground" />
                {quantity > 0 && (
                  <span className="absolute top-2 right-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-white tabular-nums">
                    {quantity}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
