import type { Receipt } from '@/features/receipts/api/receiptsApi';

// Looks for a receipt inside the lists the service worker has saved, so a
// receipt seen in a list can be opened with no internet.
export async function findSavedReceipt(matches: (receipt: Receipt) => boolean): Promise<Receipt | undefined> {
  if (!('caches' in window)) return undefined;
  const cache = await caches.open('ordalee-data');
  for (const request of await cache.keys()) {
    if (!/\/(receipts|dashboard)(\?|$)/.test(request.url)) continue;
    const body = await (await cache.match(request))?.json();
    const receipts: Receipt[] = body?.data?.receipts ?? body?.data?.recentReceipts ?? [];
    const found = receipts.find(matches);
    if (found) return found;
  }
  return undefined;
}
