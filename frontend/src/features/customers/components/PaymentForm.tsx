'use client';

import { useState, FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { ChipGroup } from '@/components/ui/chip';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PaymentMethod } from '@/features/receipts/api/receiptsApi';
import { PAYMENT_METHODS } from '@/features/receipts/utils/paymentMethods';
import { formatMinor } from '@/lib/utils/money';

interface PaymentFormProps {
  owedMinor: number;
  currency: string;
  onSubmit: (amountMinor: number, method: PaymentMethod) => Promise<void>;
  onCancel: () => void;
}

export function PaymentForm({ owedMinor, currency, onSubmit, onCancel }: PaymentFormProps) {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const amountMinor = Math.round(Number(amount) * 100);
    if (!(amountMinor > 0)) return setError('Enter the amount they paid.');
    if (amountMinor > owedMinor) return setError(`They owe ${formatMinor(owedMinor, currency)}. Enter that or less.`);
    setError('');
    setIsSaving(true);
    try {
      await onSubmit(amountMinor, method);
    } catch {
      setError("Couldn't save the payment. Try again.");
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="paymentAmount">Amount paid</Label>
        <Input id="paymentAmount" type="number" inputMode="decimal" min="0" step="0.01" placeholder="0.00" autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} />
        <Button type="button" variant="ghost" className="-ml-3 px-3 text-sm text-primary" onClick={() => setAmount(String(owedMinor / 100))}>
          Paid all: {formatMinor(owedMinor, currency)}
        </Button>
      </div>
      <ChipGroup label="Paid by" options={PAYMENT_METHODS} value={method} onChange={setMethod} />
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="grid grid-cols-2 gap-3">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={isSaving}>{isSaving ? 'Saving…' : 'Save payment'}</Button>
      </div>
    </form>
  );
}
