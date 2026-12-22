import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatMinor } from '@/lib/utils/money';
import { searchKey } from '@/lib/utils/name';
import { formatPhone, normalizePhone } from '@/lib/utils/phone';
import { Customer, findCustomer, withSameName } from '../utils/customers';

const MAX_SHOWN = 4;

function owesText(customer: Customer, currency: string): string {
  if (customer.owedMinor > 0) return `owes ${formatMinor(customer.owedMinor, currency)}`;
  return customer.owedMinor < 0 ? `paid ${formatMinor(-customer.owedMinor, currency)} in advance` : 'owes nothing';
}

interface CreditCustomerFieldsProps {
  customers: Customer[];
  currency: string;
  picked: Customer | null;
  name: string;
  phone: string;
  onPick: (customer: Customer | null) => void;
  onNameChange: (name: string) => void;
  onPhoneChange: (phone: string) => void;
}

export function CreditCustomerFields({ customers, currency, picked, name, phone, onPick, onNameChange, onPhoneChange }: CreditCustomerFieldsProps) {
  if (picked) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-xl bg-primary-soft py-2 pr-1 pl-4">
        <div className="min-w-0">
          <p className="font-semibold wrap-anywhere">{picked.name}</p>
          <p className="text-sm text-muted-foreground">{picked.phone && `${formatPhone(picked.phone)} · `}{owesText(picked, currency)}</p>
        </div>
        <Button type="button" variant="ghost" size="icon" aria-label="Choose another customer" onClick={() => onPick(null)}><X className="h-5 w-5" /></Button>
      </div>
    );
  }

  const wanted = searchKey(name);
  const suggestions = customers.filter((customer) => searchKey(customer.name).includes(wanted)).slice(0, MAX_SHOWN);
  // Typed the name of someone already known, without choosing them.
  const same = wanted && !phone.trim() && withSameName(customers, name).length === 1 ? findCustomer(customers, { name, phone: '' }) : undefined;

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="creditName">Customer name</Label>
        <Input id="creditName" autoComplete="off" maxLength={100} value={name} onChange={(e) => onNameChange(e.target.value)} />
      </div>
      {suggestions.length > 0 && (
        <ul className="space-y-2" aria-label="Your customers">
          {suggestions.map((customer) => (
            <li key={customer.key}>
              <button type="button" onClick={() => onPick(customer)}
                className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-2 text-left outline-none hover:bg-panel focus-visible:ring-2 focus-visible:ring-ring">
                <span className="min-w-0">
                  <span className="block font-semibold wrap-anywhere">{customer.name}</span>
                  {customer.phone && <span className="block text-sm text-muted-foreground">{formatPhone(customer.phone)}</span>}
                </span>
                <span className="shrink-0 text-right text-sm text-muted-foreground">{owesText(customer, currency)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="creditPhone">Phone number (optional)</Label>
        <Input id="creditPhone" type="tel" autoComplete="off" placeholder="0803 123 4567" value={phone} onChange={(e) => onPhoneChange(e.target.value)} />
      </div>
      {same && (
        <p className="rounded-xl bg-panel p-3 text-sm text-muted-foreground">
          {`This adds to ${same.name}, who ${owesText(same, currency)}. If it is someone else, add their phone number or a detail to the name, like "${same.name} Lafenwa".`}
        </p>
      )}
    </div>
  );
}

// Who the sale belongs to, or what is wrong.
export function readCreditCustomer(customers: Customer[], picked: Customer | null, name: string, phone: string):
  { customer: { id?: string; name: string; phone: string } } | { error: string } {
  if (picked) return { customer: picked };
  if (!name.trim()) return { error: 'Enter the name of the person who owes you.' };
  const normalized = phone.trim() ? normalizePhone(phone) : '';
  if (normalized === null) return { error: 'Enter a valid phone number, or leave it empty.' };
  if (!normalized && withSameName(customers, name).length > 1) {
    return { error: 'You have more than one customer with this name. Tap the right one.' };
  }
  const known = findCustomer(customers, { name, phone: normalized });
  return { customer: known ?? { name: name.trim(), phone: normalized } };
}
