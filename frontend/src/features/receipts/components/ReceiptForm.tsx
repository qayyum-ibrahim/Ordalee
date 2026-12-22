'use client';

import { useState, useMemo, FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ChipGroup } from '@/components/ui/chip';
import { FitMoney, Money } from '@/components/ui/money';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Plus, X } from 'lucide-react';
import { calculateTotals } from '../utils/calculateTotals';
import { PAYMENT_METHODS } from '../utils/paymentMethods';
import { CreateReceiptInput, DiscountType, PaymentMethod } from '../api/receiptsApi';

interface ItemRow {
  localId: string;
  name: string;
  quantity: string;
  unitPriceMajor: string;
}

interface ReceiptFormProps {
  currency: string;
  taxPercentage: number;
  onSubmit: (input: Omit<CreateReceiptInput, 'clientReceiptId'>) => void;
  isPending: boolean;
}

function emptyRow(): ItemRow {
  return { localId: crypto.randomUUID(), name: '', quantity: '1', unitPriceMajor: '' };
}

const DISCOUNT_TYPES: { value: DiscountType; label: string }[] = [
  { value: 'flat', label: 'Amount' },
  { value: 'percentage', label: 'Percent' },
];

export function ReceiptForm({ currency, taxPercentage, onSubmit, isPending }: ReceiptFormProps) {
  const [customerName, setCustomerName] = useState('');
  const [rows, setRows] = useState<ItemRow[]>([emptyRow()]);
  const [discountType, setDiscountType] = useState<DiscountType | 'none'>('none');
  const [discountValue, setDiscountValue] = useState('');
  const [notes, setNotes] = useState('');
  const [showNotes, setShowNotes] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');

  function updateRow(localId: string, patch: Partial<ItemRow>) {
    setRows((prev) => prev.map((row) => (row.localId === localId ? { ...row, ...patch } : row)));
  }
  function addRow() {
    setRows((prev) => [...prev, emptyRow()]);
  }
  function removeRow(localId: string) {
    setRows((prev) => (prev.length > 1 ? prev.filter((row) => row.localId !== localId) : prev));
  }

  const parsedItems = useMemo(
    () =>
      rows
        .filter((row) => row.name.trim() && Number(row.quantity) > 0)
        .map((row) => ({
          name: row.name.trim(),
          quantity: Number(row.quantity),
          unitPriceMinor: Math.round(Number(row.unitPriceMajor || 0) * 100),
        })),
    [rows]
  );

  const resolvedDiscountValue = discountValue ? Number(discountValue) : undefined;
  const discountValueMinor =
    discountType === 'flat' && resolvedDiscountValue ? Math.round(resolvedDiscountValue * 100) : resolvedDiscountValue;

  const totals = useMemo(
    () =>
      calculateTotals(
        parsedItems,
        discountType === 'none' ? undefined : discountType,
        discountType === 'none' ? undefined : discountValueMinor,
        taxPercentage
      ),
    [parsedItems, discountType, discountValueMinor, taxPercentage]
  );

  const canSubmit = parsedItems.length > 0 && !isPending;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    onSubmit({
      customerName: customerName.trim() || undefined,
      items: parsedItems,
      discountType: discountType === 'none' ? undefined : discountType,
      discountValue: discountType === 'none' ? undefined : discountValueMinor,
      notes: notes.trim() || undefined,
      paymentMethod,
      clientCreatedAt: new Date().toISOString(),
    });
  }

  return (
    <form onSubmit={handleSubmit} className="md:grid md:grid-cols-[1fr_20rem] md:items-start md:gap-8">
      <div className="space-y-6 pb-32 md:pb-0">
        <div className="space-y-1.5">
          <Label htmlFor="customerName">Customer name (optional)</Label>
          <Input id="customerName" autoComplete="off" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
        </div>

        <fieldset>
          <legend className="label-caps mb-2 text-muted-foreground">Items</legend>
          <div className="space-y-3">
            {rows.map((row, i) => (
              <Card key={row.localId} className="p-4">
                <div className="flex items-end gap-1">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Label htmlFor={`name-${row.localId}`}>{rows.length > 1 ? `Item ${i + 1}` : 'Item name'}</Label>
                    <Input id={`name-${row.localId}`} autoComplete="off" value={row.name}
                      onChange={(e) => updateRow(row.localId, { name: e.target.value })} />
                  </div>
                  {rows.length > 1 && (
                    <Button type="button" variant="ghost" size="icon" className="-mr-2 text-muted-foreground" aria-label={`Remove item ${i + 1}`}
                      onClick={() => removeRow(row.localId)}>
                      <X className="h-5 w-5" />
                    </Button>
                  )}
                </div>
                <div className="mt-3 grid grid-cols-[1fr_2fr] gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor={`qty-${row.localId}`}>Quantity</Label>
                    <Input id={`qty-${row.localId}`} type="number" inputMode="numeric" min="1" value={row.quantity}
                      // Typing 2 should replace the 1, not make 12.
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => updateRow(row.localId, { quantity: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`price-${row.localId}`}>Price each</Label>
                    <Input id={`price-${row.localId}`} type="number" inputMode="decimal" min="0" step="0.01" placeholder="0.00" value={row.unitPriceMajor}
                      onChange={(e) => updateRow(row.localId, { unitPriceMajor: e.target.value })} />
                  </div>
                </div>
              </Card>
            ))}
          </div>
          <Button type="button" variant="outline" className="mt-3 w-full" onClick={addRow}><Plus className="h-5 w-5" />Add item</Button>
        </fieldset>

        <div>
          <p className="label-caps mb-2 text-muted-foreground">Paid by</p>
          <ChipGroup label="Paid by" options={PAYMENT_METHODS} value={paymentMethod} onChange={setPaymentMethod} />
        </div>

        {discountType !== 'none' && (
          <div>
            <div className="flex items-center justify-between">
              <p className="label-caps text-muted-foreground">Discount</p>
              <Button type="button" variant="ghost" className="-mr-3 px-3 text-sm text-primary"
                onClick={() => { setDiscountType('none'); setDiscountValue(''); }}>Remove</Button>
            </div>
            <ChipGroup label="Discount type" options={DISCOUNT_TYPES} value={discountType}
              onChange={(value) => { setDiscountType(value); setDiscountValue(''); }} />
            <Input type="number" inputMode="decimal" min="0" max={discountType === 'percentage' ? 100 : undefined} step={discountType === 'flat' ? '0.01' : '1'}
              aria-label={discountType === 'flat' ? 'Discount amount' : 'Discount percent'} placeholder={discountType === 'flat' ? '0.00' : '10'}
              className="mt-3" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} />
          </div>
        )}

        {showNotes && (
          <div className="space-y-1.5">
            <Label htmlFor="notes">Note</Label>
            <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        )}

        {(discountType === 'none' || !showNotes) && (
          <div className="-ml-3 flex flex-wrap">
            {discountType === 'none' && <Button type="button" variant="ghost" className="px-3 text-primary" onClick={() => setDiscountType('flat')}>+ Add discount</Button>}
            {!showNotes && <Button type="button" variant="ghost" className="px-3 text-primary" onClick={() => setShowNotes(true)}>+ Add note</Button>}
          </div>
        )}
      </div>

      <div className="footer-safe-bottom fixed inset-x-0 bottom-0 z-30 rounded-t-2xl bg-card px-5 pt-4 shadow-[0_-8px_24px_rgba(40,62,120,0.08)] md:sticky md:top-8 md:rounded-2xl md:pt-5 md:shadow-(--shadow-lift)">
        {(totals.discountAmountMinor > 0 || taxPercentage > 0) && (
          <dl className="mb-2 space-y-0.5 text-sm text-muted-foreground">
            <div className="flex justify-between"><dt>Subtotal</dt><dd><Money minor={totals.subtotalMinor} currency={currency} className="font-medium" /></dd></div>
            {totals.discountAmountMinor > 0 && (
              <div className="flex justify-between"><dt>Discount</dt><dd>−<Money minor={totals.discountAmountMinor} currency={currency} className="font-medium" /></dd></div>
            )}
            {taxPercentage > 0 && (
              <div className="flex justify-between"><dt>Tax ({taxPercentage}%)</dt><dd><Money minor={totals.taxAmountMinor} currency={currency} className="font-medium" /></dd></div>
            )}
          </dl>
        )}
        <div className="mb-3 flex items-end justify-between gap-4">
          <span className="label-caps pb-1.5 text-muted-foreground">Total</span>
          <div className="min-w-0 flex-1 text-right"><FitMoney minor={totals.totalMinor} currency={currency} maxRem={1.625} /></div>
        </div>
        <Button type="submit" disabled={!canSubmit} className="w-full">{isPending ? 'Saving…' : 'Save receipt'}</Button>
      </div>
    </form>
  );
}
