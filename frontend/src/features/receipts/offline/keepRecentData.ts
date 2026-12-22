import { getDashboardStatsRequest } from '@/features/dashboard/api/dashboardApi';
import { listReceiptsRequest } from '../api/receiptsApi';

// The service worker saves every answer it passes on. Asking for these two
// means the latest receipts and sales are on the device before the internet
// goes, even if their screens were not opened.
export async function keepRecentData(businessId: string): Promise<void> {
  if (!navigator.onLine) return;
  await Promise.allSettled([
    // Same request as the first page of the receipts screen.
    listReceiptsRequest(businessId, { page: 1, limit: 20 }),
    getDashboardStatsRequest(businessId),
  ]);
}
