'use client';

import { useState, FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { ChipGroup } from '@/components/ui/chip';
import { DateInput } from '@/components/ui/date-input';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EXPENSE_CATEGORIES, ExpenseCategory, ExpenseInput } from '../api/expensesApi';

function todayValue(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' });
}

export function ExpenseForm({ onSubmit, onCancel }: { onSubmit: (input: ExpenseInput) => Promise<void>; onCancel: () => void }) {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory | ''>('');
  const [note, setNote] = useState('');
  const [day, setDay] = useState(todayValue);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const amountMinor = Math.round(Number(amount) * 100);
    if (!(amountMinor > 0)) return setError('Enter how much you spent.');
    if (!category) return setError('Choose what it was for.');
    if (!day || day > todayValue()) return setError('Choose today or an earlier day.');
    setError('');
    setIsSaving(true);
    try {
      await onSubmit({
        amountMinor, category, note: note.trim() || undefined,
        // Another day is saved as noon in Lagos, safely inside that day.
        clientCreatedAt: day === todayValue() ? new Date().toISOString() : `${day}T11:00:00.000Z`,
      });
    } catch {
      setError("Couldn't save the expense. Try again.");
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="expenseAmount">Amount spent</Label>
        <Input id="expenseAmount" type="number" inputMode="decimal" min="0" step="0.01" placeholder="0.00" autoFocus value={amount} onChange={(e) => { setAmount(e.target.value); setError(''); }} />
      </div>
      <div>
        <p className="mb-2 text-sm font-medium">What was it for?</p>
        <ChipGroup label="What was it for?" options={EXPENSE_CATEGORIES} value={category as ExpenseCategory} onChange={(value) => { setCategory(value); setError(''); }} />
      </div>
      <p className="rounded-xl bg-panel p-3 text-sm text-muted-foreground">
        Don&apos;t add goods you buy to sell. Their cost is counted when you sell them.
      </p>
      <div className="space-y-1.5">
        <Label htmlFor="expenseNote">Note (optional)</Label>
        <Input id="expenseNote" autoComplete="off" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="expenseDay">Date</Label>
        <DateInput id="expenseDay" max={todayValue()} value={day} onChange={(e) => setDay(e.target.value)} />
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="grid grid-cols-2 gap-3">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={isSaving}>{isSaving ? 'Saving…' : 'Save expense'}</Button>
      </div>
    </form>
  );
}
