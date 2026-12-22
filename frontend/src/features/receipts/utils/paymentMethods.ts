import { PaymentMethod } from '../api/receiptsApi';

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'transfer', label: 'Transfer' },
  { value: 'pos', label: 'POS' },
  { value: 'other', label: 'Other' },
];

export const PAYMENT_LABEL = Object.fromEntries(
  PAYMENT_METHODS.map((method) => [method.value, method.label])
) as Record<PaymentMethod, string>;
