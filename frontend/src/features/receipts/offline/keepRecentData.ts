import { getDashboardStatsRequest } from '@/features/dashboard/api/dashboardApi';
import { listProductsRequest } from '@/features/products/api/productsApi';
import { listCustomersRequest } from '@/features/customers/api/customersApi';
import { listExpensesRequest } from '@/features/profit/api/expensesApi';
import { listReceiptsRequest } from '../api/receiptsApi';

// The service worker saves every answer it passes on. Asking for these
// means the latest receipts, sales, products and
// balances are on the device before the
// internet goes, even if their screens were not opened.
export async function keepRecentData(businessId: string): Promise<void> {
  if (!navigator.onLine) return;
  await Promise.allSettled([
    // Same request as the first page of the receipts screen.
    listReceiptsRequest(businessId, { page: 1, limit: 20 }),
    getDashboardStatsRequest(businessId),
    listProductsRequest(businessId),
    listCustomersRequest(businessId),
    listExpensesRequest(businessId, 1),
  ]);
}
