import { announceCreditChange } from '@/features/customers/offline/creditSync';
import { offlineDb, PendingReceipt } from '@/lib/offline/db';
import { CreateReceiptInput } from '../api/receiptsApi';
import { Business } from '@/features/business/api/businessApi';
import { getNextProvisionalReceiptNumber } from './provisionalReceiptNumber';
import { pendingToReceipt } from './pendingToReceipt';
import { syncAllPending } from './syncEngine';

export async function createReceiptOffline(
  business: Business,
  formInput: Omit<CreateReceiptInput, 'clientReceiptId'>
): Promise<{ clientReceiptId: string; provisionalReceiptNumber: string }> {
  const clientReceiptId = crypto.randomUUID();
  const provisionalReceiptNumber = await getNextProvisionalReceiptNumber(business);
  const input: CreateReceiptInput = { ...formInput, clientReceiptId };

  const pending: PendingReceipt = {
    clientReceiptId,
    businessId: business._id,
    input,
    provisionalReceiptNumber,
    syncStatus: 'pending',
    attempts: 0,
    createdAt: new Date().toISOString(),
  };
  const { creditMinor = 0 } = pendingToReceipt(pending, business);

  // Both or neither: a credit sale must never be saved without its debt.
  await offlineDb.transaction('rw', offlineDb.pendingReceipts, offlineDb.creditChanges, async () => {
    await offlineDb.pendingReceipts.put(pending);
    if (creditMinor > 0) {
      await offlineDb.creditChanges.put({
        id: clientReceiptId, businessId: business._id, kind: 'credit', customerId: input.customerId, customerName: input.customerName!,
        customerPhone: input.customerPhone ?? '', amountMinor: creditMinor, method: input.paymentMethod, clientCreatedAt: input.clientCreatedAt,
      });
    }
  });
  announceCreditChange();

  // Ask the browser not to clear this device's receipts when space is low.
  void navigator.storage?.persist?.().catch(() => {});

  // Fire-and-forget — the caller navigates immediately using only local
  // data. Whether this succeeds or not happens entirely in the background.
  // Older receipts still waiting go first.
  void syncAllPending(business);

  return { clientReceiptId, provisionalReceiptNumber };
}