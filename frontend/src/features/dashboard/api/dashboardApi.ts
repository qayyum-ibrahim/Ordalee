import { apiClient } from '@/lib/services/apiClient';
import { Receipt } from '@/features/receipts/api/receiptsApi';

export interface DashboardStats {
  todayRevenueMinor: number;
  weekRevenueMinor: number;
  monthRevenueMinor: number;
  todayReceiptCount: number;
  recentReceipts: Receipt[];
  // Set when this is a copy saved on the device, not a live answer.
  savedAt?: string;
}

export async function getDashboardStatsRequest(businessId: string): Promise<DashboardStats> {
  const { data, headers } = await apiClient.get<{ data: DashboardStats }>(`/businesses/${businessId}/dashboard`);
  return { ...data.data, savedAt: headers['x-saved-at'] };
}