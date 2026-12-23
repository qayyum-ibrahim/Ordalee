'use client';

import { useId, useRef, useState, FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { parseCost } from '@/features/profit/utils/cost';
import { ProductInput } from '../api/productsApi';
import { ProductOption } from '../hooks/useProducts';
import { cleanProductName, MAX_PRODUCT_NAME, productNameKey } from '../utils/productName';

interface ProductFormProps {
  editing?: ProductOption;
  products: ProductOption[];
  submitLabel: string;
  isPending?: boolean;
  onSubmit: (input: ProductInput) => void;
  onCancel: () => void;
}

export function ProductForm({ editing, products, submitLabel, isPending, onSubmit, onCancel }: ProductFormProps) {
  const id = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(editing?.name ?? '');
  const [price, setPrice] = useState(editing ? String(editing.priceMinor / 100) : '');
  const [cost, setCost] = useState(editing?.costMinor === undefined ? '' : String(editing.costMinor / 100));
  const [error, setError] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const key = productNameKey(name);
    const priceMinor = Math.round(Number(price) * 100);
    if (!key) return setError('Enter the product name.');
    if (!(priceMinor > 0)) return setError('Enter a price above zero.');
    if (key !== editing?.key && products.some((product) => product.key === key)) {
      return setError('You already have a product with this name.');
    }
    const costMinor = parseCost(cost);
    if (cost.trim() && costMinor === undefined) return setError('Enter a cost of zero or more, or leave it empty.');
    setError('');
    onSubmit({ name: cleanProductName(name), priceMinor, costMinor: costMinor ?? null });
    if (!editing) {
      // Ready for the next one.
      setName('');
      setPrice('');
      setCost('');
      nameRef.current?.focus();
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-name`}>Product name</Label>
        <Input ref={nameRef} id={`${id}-name`} autoFocus autoComplete="off" maxLength={MAX_PRODUCT_NAME} value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-price`}>Selling price</Label>
        <Input id={`${id}-price`} type="number" inputMode="decimal" min="0" step="0.01" placeholder="0.00" value={price} onChange={(e) => setPrice(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-cost`}>Your cost (optional)</Label>
        <Input id={`${id}-cost`} type="number" inputMode="decimal" min="0" step="0.01" placeholder="0.00" value={cost} onChange={(e) => setCost(e.target.value)} />
        <p className="text-sm text-muted-foreground">What one costs you to buy or make. Only you see this. It is how Ordalee works out your profit.</p>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="grid grid-cols-2 gap-3">
        <Button type="button" variant="outline" onClick={onCancel}>{editing ? 'Cancel' : 'Done'}</Button>
        <Button type="submit" disabled={isPending}>{isPending ? 'Saving…' : submitLabel}</Button>
      </div>
    </form>
  );
}
