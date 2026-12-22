import { isAxiosError } from 'axios';
import { offlineDb } from '@/lib/offline/db';
import { queryClient } from '@/lib/services/queryClient';
import { PaymentMethod } from '@/features/receipts/api/receiptsApi';
import { createPaymentRequest, listCustomersRequest } from '../api/customersApi';
import { Customer, isCounted } from '../utils/customers';

export const CREDIT_CHANGED = 'credit-changed';

export function announceCreditChange() {
  window.dispatchEvent(new Event(CREDIT_CHANGED));
}

// Saved on the device first, like a receipt. The caller starts the sync.
export async function addPayment(businessId: string, customer: Customer, amountMinor: number, method: PaymentMethod): Promise<void> {
  await offlineDb.creditChanges.put({
    id: crypto.randomUUID(), businessId, kind: 'payment', customerId: customer.id, customerName: customer.name,
    customerPhone: customer.phone, amountMinor, method, clientCreatedAt: new Date().toISOString(),
  });
  announceCreditChange();
}

let isCreditSupported = false;

// A server from before credit would save the sale as paid in full and the
// debt would be lost. Until it is updated, the sale waits on the device.
export async function serverSupportsCredit(businessId: string): Promise<boolean> {
  if (isCreditSupported) return true;
  try {
    await listCustomersRequest(businessId);
    isCreditSupported = true;
  } catch (error) {
    if (!isAxiosError(error)) throw error;
  }
  return isCreditSupported;
}

// Runs after the receipts, so the debts are on the server first.
export async function syncPayments(businessId: string): Promise<void> {
  const changes = await offlineDb.creditChanges.where('businessId').equals(businessId).sortBy('clientCreatedAt');
  if (changes.length === 0) return;

  let hasSent = false;
  try {
    for (const change of changes) {
      if (change.kind !== 'payment' || change.syncedAt) continue;
      const { id, customerId, customerName, customerPhone, amountMinor, method, clientCreatedAt } = change;
      const payment = await createPaymentRequest(businessId, {
        clientPaymentId: id, customerId, customerName, customerPhone, amountMinor, method, clientCreatedAt,
      });
      await offlineDb.creditChanges.update(id, { syncedAt: payment.createdAt });
      hasSent = true;
    }

    const list = await listCustomersRequest(businessId);
    if (list.savedAt) return; // An old copy. The next round finishes this.
    queryClient.setQueryData(['customers', businessId], list);
    const synced = await offlineDb.creditChanges.where('businessId').equals(businessId).toArray();
    await offlineDb.creditChanges.bulkDelete(synced.filter((change) => isCounted(change, list)).map((change) => change.id));
  } catch {
    // Not reachable. Everything is still on the device for the next round.
  } finally {
    announceCreditChange();
    void queryClient.invalidateQueries({ queryKey: ['customer', businessId] });
    if (hasSent) refreshReceipts(businessId);
  }
}

// A payment changes what is owed on receipts.
export function refreshReceipts(businessId: string) {
  void queryClient.invalidateQueries({ queryKey: ['receipts', businessId] });
  void queryClient.invalidateQueries({ queryKey: ['receipt'] });
  void queryClient.invalidateQueries({ queryKey: ['dashboard', businessId] });
}
