import { IReceiptItem } from '../models/Receipt.model';
import { calculateLineTotal } from './calculateReceiptTotals';

export function isValidCost(cost: unknown): cost is number {
  return typeof cost === 'number' && Number.isInteger(cost) && cost >= 0;
}

// What the goods on a sale cost the seller, and how many items have no cost
// yet. Kept on the sale, so changing a product later never changes past days.
export function calculateCosts(items: Pick<IReceiptItem, 'quantity' | 'costMinor'>[]) {
  let costTotalMinor = 0;
  let missingCostCount = 0;
  for (const { quantity, costMinor } of items) {
    if (costMinor === undefined || costMinor === null) missingCostCount += 1;
    else costTotalMinor += calculateLineTotal(quantity, costMinor);
  }
  return { costTotalMinor, missingCostCount };
}
