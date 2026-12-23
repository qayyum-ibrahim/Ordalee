'use client';

import { useState, FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Money } from '@/components/ui/money';
import { useProducts } from '@/features/products/hooks/useProducts';
import { Receipt, updateReceiptCostsRequest } from '@/features/receipts/api/receiptsApi';
import { cn } from '@/lib/utils';
import { getApiErrorMessage } from '@/lib/utils/apiError';
import { parseCost } from '../utils/cost';
import { nameKey } from '@/lib/utils/name';

interface SaleProfitProps {
  receipt: Receipt;
  currency: string;
  canEdit: boolean;
  onSaved: (receipt: Receipt) => void;
}

// Closed at first: the seller may be showing this screen to the customer.
export function SaleProfit({ receipt, currency, canEdit, onSaved }: SaleProfitProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { products } = useProducts(receipt.businessId);
  const queryClient = useQueryClient();
  const [typed, setTyped] = useState<Record<number, string>>({});
  const [error, setError] = useState('');

  const missingCount = receipt.missingCostCount ?? receipt.items.length;
  const incomeMinor = receipt.totalMinor - receipt.taxAmountMinor;
  const profitMinor = incomeMinor - (receipt.costTotalMinor ?? 0);

  // The product's cost today is a good first guess.
  function costText(i: number): string {
    if (typed[i] !== undefined) return typed[i];
    const costMinor = products.find((product) => product.key === nameKey(receipt.items[i].name))?.costMinor;
    return costMinor === undefined ? '' : String(costMinor / 100);
  }

  const mutation = useMutation({
    mutationFn: (costs: (number | null)[]) => updateReceiptCostsRequest(receipt.businessId, receipt._id, costs),
    onSuccess: (updated) => {
      onSaved(updated);
      void queryClient.invalidateQueries({ queryKey: ['dashboard', receipt.businessId] });
      toast.success('Costs saved.');
    },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const costs = receipt.items.map((item, i) => item.costMinor ?? parseCost(costText(i)) ?? null);
    if (costs.every((cost, i) => cost === (receipt.items[i].costMinor ?? null))) return setError('Enter what at least one item cost you.');
    setError('');
    mutation.mutate(costs);
  }

  return (
    <div>
      <Button variant="ghost" className="w-full text-primary" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
        {missingCount > 0 ? 'Add costs to see my profit' : 'See my profit'}
        <ChevronDown className={cn('h-5 w-5 transition-transform', isOpen && 'rotate-180')} />
      </Button>
      {isOpen && (
        <Card className="mt-1 p-4">
          <p className="mb-3 text-sm text-muted-foreground">Only you see this. It is never on the receipt.</p>
          <dl className="space-y-1.5">
            <div className="flex justify-between"><dt>Sale{receipt.taxAmountMinor > 0 && ' without tax'}</dt><dd><Money minor={incomeMinor} currency={currency} /></dd></div>
            <div className="flex justify-between">
              <dt>Cost of goods</dt>
              <dd>{missingCount === receipt.items.length ? <span className="text-muted-foreground">Not known</span> : <>−<Money minor={receipt.costTotalMinor ?? 0} currency={currency} /></>}</dd>
            </div>
            {missingCount < receipt.items.length && (
              <div className={cn('flex justify-between border-t border-border pt-2 text-lg font-semibold', profitMinor < 0 ? 'text-destructive' : missingCount > 0 ? 'text-warning' : 'text-success')}>
                <dt>{profitMinor < 0 ? 'Loss' : 'Profit'}{missingCount > 0 && (profitMinor < 0 ? ', at least' : ', at most')}</dt>
                <dd><Money minor={Math.abs(profitMinor)} currency={currency} /></dd>
              </div>
            )}
          </dl>
          {missingCount > 0 && (canEdit ? (
            <form onSubmit={handleSubmit} className="mt-4 space-y-4 border-t border-border pt-4">
              {receipt.items.map((item, i) => item.costMinor === undefined && (
                <div key={i} className="space-y-1.5">
                  <Label htmlFor={`cost-${i}`}>{item.name}: what one cost you</Label>
                  <Input id={`cost-${i}`} type="number" inputMode="decimal" min="0" step="0.01" placeholder="0.00" value={costText(i)}
                    onChange={(e) => setTyped((current) => ({ ...current, [i]: e.target.value }))} />
                </div>
              ))}
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={mutation.isPending}>{mutation.isPending ? 'Saving…' : 'Save costs'}</Button>
            </form>
          ) : <p className="mt-3 text-sm text-muted-foreground">You can add the missing costs after this sale syncs.</p>)}
        </Card>
      )}
    </div>
  );
}
