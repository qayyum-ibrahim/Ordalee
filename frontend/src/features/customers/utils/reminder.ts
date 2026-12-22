import { formatMinor } from '@/lib/utils/money';
import { Business } from '@/features/business/api/businessApi';
import { Customer } from './customers';

// Opens WhatsApp with the message written. The seller reads it and sends it.
// With no phone number saved, WhatsApp asks who to send it to.
export function reminderLink(customer: Customer, business: Business): string {
  const message = `Hello ${customer.name}, this is a friendly reminder from ${business.name}. ` +
    `Your balance is ${formatMinor(customer.owedMinor, business.currency)}. Please pay when you can. Thank you.`;
  return `https://wa.me/${customer.phone.replace('+', '')}?text=${encodeURIComponent(message)}`;
}
