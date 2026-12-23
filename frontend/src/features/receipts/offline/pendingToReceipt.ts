import { Business } from '@/features/business/api/businessApi';
import { PendingReceipt } from '@/lib/offline/db';
import { Receipt } from '../api/receiptsApi';
import { calculateCosts, calculateCredit, calculateLineTotal, calculateTotals } from '../utils/calculateTotals';

export function pendingToReceipt(pending: PendingReceipt, business: Business): Receipt {
  const totals = calculateTotals(
    pending.input.items,
    pending.input.discountType,
    pending.input.discountValue,
    business.taxPercentage
  );

  const creditMinor = calculateCredit(totals.totalMinor, pending.input.paidNowMinor);

  return {
    _id: pending.clientReceiptId,
    businessId: business._id,
    clientReceiptId: pending.clientReceiptId,
    receiptNumber: pending.provisionalReceiptNumber,
    customerName: pending.input.customerName,
    items: pending.input.items.map((item) => ({ ...item, subtotalMinor: calculateLineTotal(item.quantity, item.unitPriceMinor) })),
    ...totals,
    ...calculateCosts(pending.input.items),
    customerId: pending.input.customerId,
    customerPhone: pending.input.customerPhone,
    creditMinor,
    owedMinor: creditMinor,
    discountType: pending.input.discountType,
    discountValue: pending.input.discountValue,
    taxPercentage: business.taxPercentage,
    notes: pending.input.notes,
    paymentMethod: pending.input.paymentMethod,
    status: 'completed',
    clientCreatedAt: pending.input.clientCreatedAt,
    createdAt: pending.createdAt,
  };
}