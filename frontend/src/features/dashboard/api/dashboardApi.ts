import { apiClient } from '@/lib/services/apiClient';
import type { PeriodResult } from '@/features/profit/utils/result';
import { Receipt } from '@/features/receipts/api/receiptsApi';

export interface DashboardStats {
  // Everything saved on the server up to this moment is counted. These four
  // are missing on a server from before profit.
  asOf?: string;
  today?: PeriodResult;
  week?: PeriodResult;
  month?: PeriodResult;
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