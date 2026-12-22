import { CreditChange } from '@/lib/offline/db';
import { nameKey } from '@/lib/utils/name';
import { CustomerList } from '../api/customersApi';

export interface Customer {
  key: string; // name and phone together
  id?: string; // Missing until the server knows them
  name: string;
  phone: string;
  owedMinor: number;
}

interface CustomerRef {
  id?: string;
  name: string;
  phone: string; // Already in +234... form, or ''
}

export function customerKey(name: string, phone: string): string {
  return `${nameKey(name)}|${phone}`;
}

export function customerLink(customer: { id?: string; key: string }): string {
  return `/customers/view?c=${encodeURIComponent(customer.id ?? customer.key)}`;
}

export function withSameName(customers: Customer[], name: string): Customer[] {
  const key = nameKey(name);
  return customers.filter((customer) => nameKey(customer.name) === key);
}

// Keep in step with resolveCustomer in the backend.
export function findCustomer(customers: Customer[], ref: CustomerRef): Customer | undefined {
  const known = ref.id && customers.find((customer) => customer.id === ref.id);
  if (known) return known;
  if (!ref.phone) {
    const sameName = withSameName(customers, ref.name);
    if (sameName.length === 1) return sameName[0];
  }
  const key = customerKey(ref.name, ref.phone);
  return customers.find((customer) => customer.key === key);
}

export function isCounted(change: CreditChange, list: CustomerList | undefined): boolean {
  return !!list && !!change.syncedAt && change.syncedAt <= list.asOf;
}

// The server's balances, plus what this device knows and the list doesn't.
export function buildCustomers(list: CustomerList | undefined, changes: CreditChange[]): Customer[] {
  const customers: Customer[] = (list?.customers ?? []).map(({ _id, name, phone, owedMinor }) => ({
    key: customerKey(name, phone), id: _id, name, phone, owedMinor,
  }));
  for (const change of changes) {
    if (isCounted(change, list)) continue;
    let customer = findCustomer(customers, { id: change.customerId, name: change.customerName, phone: change.customerPhone });
    if (!customer) {
      customer = { key: customerKey(change.customerName, change.customerPhone), name: change.customerName, phone: change.customerPhone, owedMinor: 0 };
      customers.push(customer);
    }
    customer.owedMinor += change.kind === 'credit' ? change.amountMinor : -change.amountMinor;
  }
  return customers.sort((a, b) => b.owedMinor - a.owedMinor || a.name.localeCompare(b.name));
}

export function totalOwed(customers: Customer[]): number {
  return customers.reduce((sum, customer) => sum + Math.max(0, customer.owedMinor), 0);
}
