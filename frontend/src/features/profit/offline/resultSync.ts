import { isAxiosError } from 'axios';
import { offlineDb, ResultChange } from '@/lib/offline/db';
import { queryClient } from '@/lib/services/queryClient';
import { getDashboardStatsRequest } from '@/features/dashboard/api/dashboardApi';
import type { Receipt } from '@/features/receipts/api/receiptsApi';
import { createExpenseRequest, ExpenseInput } from '../api/expensesApi';
import { isCounted } from '../utils/result';

export const RESULT_CHANGED = 'result-changed';

export function announceResultChange() {
  window.dispatchEvent(new Event(RESULT_CHANGED));
}

export function saleToChange(receipt: Receipt): ResultChange {
  return {
    id: receipt.clientReceiptId, businessId: receipt.businessId, kind: 'sale', at: receipt.clientCreatedAt,
    salesMinor: receipt.totalMinor, taxMinor: receipt.taxAmountMinor, costMinor: receipt.costTotalMinor ?? 0, expensesMinor: 0,
    itemCount: receipt.items.length, missingCostCount: receipt.missingCostCount ?? receipt.items.length,
  };
}

// Saved on the device first, like a sale. The caller starts the sync.
export async function addExpense(businessId: string, input: ExpenseInput): Promise<void> {
  await offlineDb.resultChanges.put({
    id: crypto.randomUUID(), businessId, kind: 'expense', at: input.clientCreatedAt, salesMinor: 0, taxMinor: 0, costMinor: 0,
    expensesMinor: input.amountMinor, itemCount: 0, missingCostCount: 0, category: input.category, note: input.note,
  });
  announceResultChange();
}

let isProfitSupported = false;

// A server from before profit would drop the costs. Until it is updated,
// anything with a cost waits on the device.
export async function serverSupportsProfit(businessId: string): Promise<boolean> {
  if (isProfitSupported) return true;
  try {
    isProfitSupported = !!(await getDashboardStatsRequest(businessId)).asOf;
  } catch (error) {
    if (!isAxiosError(error)) throw error;
  }
  return isProfitSupported;
}

// Sends waiting expenses, then lets go of what the server's totals include.
export async function syncResults(businessId: string): Promise<void> {
  const changes = await offlineDb.resultChanges.where('businessId').equals(businessId).sortBy('at');
  if (changes.length === 0) return;
  try {
    for (const change of changes) {
      if (change.kind !== 'expense' || change.syncedAt) continue;
      const expense = await createExpenseRequest(businessId, {
        clientExpenseId: change.id, category: change.category!, note: change.note, amountMinor: change.expensesMinor, clientCreatedAt: change.at,
      });
      await offlineDb.resultChanges.update(change.id, { syncedAt: expense.createdAt });
      void queryClient.invalidateQueries({ queryKey: ['expenses', businessId] });
    }

    const stats = await getDashboardStatsRequest(businessId);
    if (stats.savedAt || !stats.asOf) return; // An old copy. The next round finishes this.
    queryClient.setQueryData(['dashboard', businessId], stats);
    const synced = await offlineDb.resultChanges.where('businessId').equals(businessId).toArray();
    await offlineDb.resultChanges.bulkDelete(synced.filter((change) => isCounted(change, stats)).map((change) => change.id));
  } catch {
    // Not reachable. Everything is still on the device for the next round.
  } finally {
    announceResultChange();
  }
}
