import { toast } from 'sonner';
import { offlineDb } from '@/lib/offline/db';
import { serverSupportsProfit } from '@/features/profit/offline/resultSync';
import { queryClient } from '@/lib/services/queryClient';
import { getApiErrorCode, getApiErrorMessage } from '@/lib/utils/apiError';
import { createProductRequest, listProductsRequest, ProductInput } from '../api/productsApi';
import { cleanProductName, productNameKey } from '../utils/productName';

export const PRODUCTS_CHANGED = 'products-changed';

// The server's final answer about a product. Any other error, such as no
// internet, means try again later.
const FINAL_ERRORS = ['PRODUCT_EXISTS', 'PRODUCT_LIMIT', 'VALIDATION_ERROR'];

function announceChange() {
  window.dispatchEvent(new Event(PRODUCTS_CHANGED));
}

// Saved on the device first, like a receipt, so it works with no internet.
export async function addProducts(businessId: string, inputs: ProductInput[]): Promise<void> {
  if (inputs.length === 0) return;
  await offlineDb.pendingProducts.bulkPut(inputs.map((input) => ({
    clientProductId: crypto.randomUUID(), businessId, name: cleanProductName(input.name), priceMinor: input.priceMinor,
    costMinor: input.costMinor ?? undefined,
  })));
  announceChange();
  void syncPendingProducts(businessId);
}

let isSyncing = false;

export async function syncPendingProducts(businessId: string): Promise<void> {
  if (isSyncing) return;
  isSyncing = true;
  try {
    const pending = await offlineDb.pendingProducts.where('businessId').equals(businessId).toArray();
    if (pending.length === 0) return;

    for (const { clientProductId, name, priceMinor, costMinor } of pending) {
      if (costMinor !== undefined && !(await serverSupportsProfit(businessId))) return;
      try {
        await createProductRequest(businessId, { clientProductId, name, priceMinor, costMinor });
      } catch (error) {
        const code = getApiErrorCode(error);
        if (!code || !FINAL_ERRORS.includes(code)) return;
        // PRODUCT_EXISTS needs no message: the product is there already.
        if (code !== 'PRODUCT_EXISTS') {
          await offlineDb.pendingProducts.delete(clientProductId);
          toast.error(`${name} was not saved. ${getApiErrorMessage(error)}`);
        }
      }
    }

    // Let go of the device's copy only once the server's list shows it, so a
    // product never disappears in between.
    const list = await listProductsRequest(businessId);
    queryClient.setQueryData(['products', businessId], list);
    const onServer = new Set(list.products.map((product) => productNameKey(product.name)));
    const done = pending.filter((product) => onServer.has(productNameKey(product.name)));
    await offlineDb.pendingProducts.bulkDelete(done.map((product) => product.clientProductId));
  } catch {
    // The list could not be loaded. The next round finishes this.
  } finally {
    isSyncing = false;
    announceChange();
  }
}
