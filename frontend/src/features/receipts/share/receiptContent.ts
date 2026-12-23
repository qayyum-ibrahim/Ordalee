import { Business } from '@/features/business/api/businessApi';
import { formatMinor } from '@/lib/utils/money';
import { Receipt } from '../api/receiptsApi';
import { PAYMENT_LABEL } from '../utils/paymentMethods';

interface Line {
  label: string;
  value: string;
  isStrong?: boolean;
}

export interface ReceiptContent {
  businessName: string;
  contacts: string[];
  total: string;
  status: { text: string; isOwed: boolean };
  details: Line[];
  items: { name: string; total: string; sum: string }[];
  totals: Line[];
  notes?: string;
  thanks: string;
  madeWith: string;
  isVoid: boolean;
}

const PAID_BY = { cash: 'Paid by cash', transfer: 'Paid by transfer', pos: `Paid by ${PAYMENT_LABEL.pos}`, other: 'Paid' };

// Everything a customer sees, for both the picture and the PDF. The seller's
// costs and profit must never be added here.
export function getReceiptContent(receipt: Receipt, business: Business): ReceiptContent {
  const money = (minor: number) => formatMinor(minor, business.currency);
  const owedMinor = receipt.owedMinor ?? 0;
  const hasExtras = receipt.discountAmountMinor > 0 || receipt.taxAmountMinor > 0;

  const totals: Line[] = [];
  if (hasExtras) totals.push({ label: 'Subtotal', value: money(receipt.subtotalMinor) });
  if (receipt.discountAmountMinor > 0) totals.push({ label: 'Discount', value: `-${money(receipt.discountAmountMinor)}` });
  if (receipt.taxAmountMinor > 0) totals.push({ label: `Tax (${receipt.taxPercentage}%)`, value: money(receipt.taxAmountMinor) });
  totals.push({ label: 'Total', value: money(receipt.totalMinor), isStrong: true });
  if ((receipt.creditMinor ?? 0) > 0) {
    totals.push({ label: 'Paid', value: money(receipt.totalMinor - owedMinor) });
    totals.push({ label: 'Balance to pay', value: money(owedMinor) });
  }

  return {
    businessName: business.name,
    contacts: [business.phone, business.address].filter((line): line is string => !!line),
    total: money(receipt.totalMinor),
    status: owedMinor > 0
      ? { text: `Balance to pay: ${money(owedMinor)}`, isOwed: true }
      : { text: PAID_BY[receipt.paymentMethod], isOwed: false },
    details: [
      { label: 'Receipt', value: receipt.receiptNumber },
      { label: 'Customer', value: receipt.customerName || 'Walk-in customer' },
      {
        label: 'Date',
        value: new Date(receipt.clientCreatedAt).toLocaleDateString('en-NG', { year: 'numeric', month: 'short', day: 'numeric' }),
      },
    ],
    items: receipt.items.map((item) => ({
      name: item.name,
      total: money(item.subtotalMinor),
      sum: `${item.quantity} × ${money(item.unitPriceMinor)}`,
    })),
    totals,
    notes: receipt.notes || undefined,
    thanks: `Thank you for choosing ${business.name}.`,
    madeWith: 'Made with Ordalee',
    isVoid: receipt.status === 'void',
  };
}

export const RECEIPT_COLOR = {
  primary: '#3560DB',
  text: '#1D2433',
  muted: '#626B80',
  border: '#E4E8F1',
  behind: '#DDE4F3',
  paid: '#12704A',
  paidSoft: '#E5F5ED',
  owed: '#8A5208',
  owedSoft: '#FDF1DE',
  void: 'rgba(190, 52, 40, 0.3)',
};
