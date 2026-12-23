import { ReceiptItemInput, DiscountType } from '../api/receiptsApi';

export interface ReceiptTotals {
  subtotalMinor: number;
  discountAmountMinor: number;
  taxAmountMinor: number;
  totalMinor: number;
}

// Rounded to a whole kobo, because the quantity can be a part, like 0.333.
// Keep in step with calculateLineTotal in the backend.
export function calculateLineTotal(quantity: number, unitPriceMinor: number): number {
  return Math.round(quantity * unitPriceMinor);
}

// Keep in step with calculateCosts in the backend.
export function calculateCosts(items: ReceiptItemInput[]): { costTotalMinor: number; missingCostCount: number } {
  const known = items.filter((item) => item.costMinor !== undefined);
  return {
    costTotalMinor: known.reduce((sum, item) => sum + calculateLineTotal(item.quantity, item.costMinor!), 0),
    missingCostCount: items.length - known.length,
  };
}

// The part that is owed. Missing `paidNowMinor` means paid in full.
export function calculateCredit(totalMinor: number, paidNowMinor: number | undefined): number {
  return paidNowMinor === undefined ? 0 : Math.max(0, totalMinor - paidNowMinor);
}

export function calculateTotals(
  items: ReceiptItemInput[],
  discountType: DiscountType | undefined,
  discountValue: number | undefined,
  taxPercentage: number
): ReceiptTotals {
  const subtotalMinor = items.reduce((sum, item) => sum + calculateLineTotal(item.quantity, item.unitPriceMinor), 0);

  let discountAmountMinor = 0;
  if (discountType === 'flat' && discountValue) {
    discountAmountMinor = Math.min(discountValue, subtotalMinor);
  } else if (discountType === 'percentage' && discountValue) {
    discountAmountMinor = Math.round((subtotalMinor * discountValue) / 100);
  }

  const taxableAmount = subtotalMinor - discountAmountMinor;
  const taxAmountMinor = Math.round((taxableAmount * taxPercentage) / 100);
  const totalMinor = taxableAmount + taxAmountMinor;

  return { subtotalMinor, discountAmountMinor, taxAmountMinor, totalMinor };
}