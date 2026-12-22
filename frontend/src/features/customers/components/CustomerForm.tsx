'use client';

import { useState, FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cleanName } from '@/lib/utils/name';
import { formatPhone, normalizePhone } from '@/lib/utils/phone';
import { Customer } from '../utils/customers';

interface CustomerFormProps {
  customer: Customer;
  isPending: boolean;
  onSubmit: (input: { name: string; phone: string }) => void;
  onCancel: () => void;
}

export function CustomerForm({ customer, isPending, onSubmit, onCancel }: CustomerFormProps) {
  const [name, setName] = useState(customer.name);
  const [phone, setPhone] = useState(customer.phone && formatPhone(customer.phone));
  const [error, setError] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const normalized = phone.trim() ? normalizePhone(phone) : '';
    if (!name.trim()) return setError('Enter the customer name.');
    if (normalized === null) return setError('Enter a valid phone number, or leave it empty.');
    setError('');
    onSubmit({ name: cleanName(name), phone: normalized });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="customerEditName">Customer name</Label>
        <Input id="customerEditName" autoComplete="off" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="customerEditPhone">Phone number (optional)</Label>
        <Input id="customerEditPhone" type="tel" autoComplete="off" placeholder="0803 123 4567" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="grid grid-cols-2 gap-3">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={isPending}>{isPending ? 'Saving…' : 'Save'}</Button>
      </div>
    </form>
  );
}
