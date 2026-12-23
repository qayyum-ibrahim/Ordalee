import { isAxiosError } from 'axios';
import { offlineDb } from '@/lib/offline/db';
import { createReceiptRequest } from '../api/receiptsApi';
import { reconcileSequence } from './provisionalReceiptNumber';
import { Business } from '@/features/business/api/businessApi';
import { syncPendingProducts } from '@/features/products/offline/productSync';
import { serverSupportsCredit, syncPayments } from '@/features/customers/offline/creditSync';
import { saleToChange, serverSupportsProfit, syncResults } from '@/features/profit/offline/resultSync';
import { queryClient } from '@/lib/services/queryClient';

const MAX_ATTEMPTS = 5;

// Returns false when the server could not be reached, so there is no point in
// trying the next receipt yet.
async function syncPendingReceipt(clientReceiptId: string, business: Business): Promise<boolean> {
  const pending = await offlineDb.pendingReceipts.get(clientReceiptId);
  if (!pending || pending.syncStatus === 'syncing') return true;
  if (pending.input.items.some((item) => item.costMinor !== undefined) && !(await serverSupportsProfit(business._id))) return false;
  if (pending.input.paidNowMinor !== undefined && !(await serverSupportsCredit(business._id))) return false;

  await offlineDb.pendingReceipts.update(clientReceiptId, { syncStatus: 'syncing' });

  try {
    // Idempotent on clientReceiptId (Milestone 3) — safe to call again
    // even if a previous attempt actually succeeded but the response
    // never made it back to this device.
    const synced = await createReceiptRequest(business._id, pending.input);
    await reconcileSequence(business._id, business.receiptPrefix, extractSequence(synced.receiptNumber));

    if (synced.receiptNumber !== pending.provisionalReceiptNumber) {
      // Rare — only happens with genuinely concurrent offline creation
      // across two devices. Surfaced to the user, never silently swapped.
      window.dispatchEvent(new CustomEvent('receipt-number-reconciled', {
        detail: { clientReceiptId, provisional: pending.provisionalReceiptNumber, actual: synced.receiptNumber },
      }));
    }

    await offlineDb.transaction('rw', offlineDb.pendingReceipts, offlineDb.creditChanges, offlineDb.resultChanges, async () => {
      await offlineDb.pendingReceipts.delete(clientReceiptId);
      // Counted on this device until the customer list includes it.
      await offlineDb.creditChanges.update(clientReceiptId, { syncedAt: synced.createdAt, amountMinor: synced.creditMinor ?? 0, customerId: synced.customerId });
      if (await offlineDb.resultChanges.get(clientReceiptId)) {
        await offlineDb.resultChanges.put({ ...saleToChange(synced), syncedAt: synced.createdAt });
      }
    });
    queryClient.invalidateQueries({ queryKey: ['receipts', business._id] });
    queryClient.invalidateQueries({ queryKey: ['dashboard', business._id] });
    queryClient.invalidateQueries({ queryKey: ['products', business._id] }); // Most sold may have changed
    window.dispatchEvent(new CustomEvent('receipt-synced', { detail: { clientReceiptId, receipt: synced } }));
    return true;
  } catch (error) {
    // No internet, a sleeping server or an ended login says nothing about
    // the receipt. Only count it when the server refused the receipt itself.
    const status = isAxiosError(error) ? error.response?.status : undefined;
    const isRefused = status !== undefined && status >= 400 && status < 500 && ![401, 408, 429].includes(status);
    const attempts = pending.attempts + (isRefused ? 1 : 0);
    await offlineDb.pendingReceipts.update(clientReceiptId, {
      syncStatus: attempts >= MAX_ATTEMPTS ? 'failed' : 'pending',
      attempts,
      lastError: error instanceof Error ? error.message : 'Unknown error',
    });
    return isRefused;
  }
}

function extractSequence(receiptNumber: string): number {
  const match = receiptNumber.match(/(\d+)$/);
  return match ? parseInt(match[1], 10) : 0;
}

// If the app was closed in the middle of a sync, that receipt would stay on
// "syncing" and never be tried again. Sending it twice is safe.
export async function releaseInterruptedSyncs(): Promise<void> {
  await offlineDb.pendingReceipts.where('syncStatus').equals('syncing').modify({ syncStatus: 'pending' });
}

let isRunning = false;
let isWanted = false;

// Sends receipts one at a time, oldest first. The server numbers them in the
// order they arrive, and the customer may already have a PDF with the number
// this device gave, so the two orders must be the same.
export async function syncAllPending(business: Business): Promise<void> {
  void syncPendingProducts(business._id);

  // Asked again while running: go round once more at the end, never at the
  // same time.
  isWanted = true;
  if (isRunning) return;
  isRunning = true;
  try {
    while (isWanted) {
      isWanted = false;
      const pending = await offlineDb.pendingReceipts.where('businessId').equals(business._id).sortBy('createdAt');
      for (const receipt of pending) {
        if (!(await syncPendingReceipt(receipt.clientReceiptId, business))) return;
      }
      await syncPayments(business._id);
      await syncResults(business._id);
    }
  } finally {
    isRunning = false;
  }
}

// Sales, payments and expenses that are only on this device.
export async function countUnsynced(): Promise<number> {
  const payments = await offlineDb.creditChanges.filter((change) => change.kind === 'payment' && !change.syncedAt).count();
  const expenses = await offlineDb.resultChanges.filter((change) => change.kind === 'expense' && !change.syncedAt).count();
  return payments + expenses + (await offlineDb.pendingReceipts.count());
}