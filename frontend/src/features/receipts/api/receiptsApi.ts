import { isAxiosError } from 'axios';
import { findSavedReceipt } from '@/lib/offline/savedReceipts';
import { apiClient } from '@/lib/services/apiClient';

export type PaymentMethod = 'cash' | 'transfer' | 'pos' | 'other';
export type DiscountType = 'flat' | 'percentage';

export interface ReceiptItemInput {
  name: string;
  quantity: number;
  unitPriceMinor: number;
  costMinor?: number; // What one cost the seller. Private: never on a receipt or PDF
}

export interface Receipt {
  _id: string;
  businessId: string;
  clientReceiptId: string;
  receiptNumber: string;
  customerName?: string;
  items: (ReceiptItemInput & { subtotalMinor: number })[];
  subtotalMinor: number;
  discountType?: DiscountType;
  discountValue?: number;
  discountAmountMinor: number;
  taxPercentage: number;
  taxAmountMinor: number;
  totalMinor: number;
  customerId?: string; // Only for a sale on credit
  customerPhone?: string; // Only on a receipt still on this device
  costTotalMinor?: number; // Missing on sales from before costs existed
  missingCostCount?: number;
  creditMinor?: number; // Not paid on the day. Missing or 0 = paid in full
  owedMinor?: number; // Still owed today
  notes?: string;
  paymentMethod: PaymentMethod;
  status: 'completed' | 'void';
  voidedAt?: string;
  clientCreatedAt: string;
  createdAt: string;
}

export interface CreateReceiptInput {
  clientReceiptId: string;
  customerName?: string;
  items: ReceiptItemInput[];
  discountType?: DiscountType;
  discountValue?: number;
  notes?: string;
  paymentMethod: PaymentMethod;
  clientCreatedAt: string;
  // Only for a sale on credit
  paidNowMinor?: number;
  customerId?: string;
  customerPhone?: string;
}

export async function createReceiptRequest(businessId: string, input: CreateReceiptInput): Promise<Receipt> {
  const { data } = await apiClient.post<{ data: Receipt }>(`/businesses/${businessId}/receipts`, input);
  return data.data;
}

async function getReceipt(url: string, matches: (receipt: Receipt) => boolean): Promise<Receipt> {
  try {
    const { data } = await apiClient.get<{ data: Receipt }>(url);
    return data.data;
  } catch (error) {
    const isUnreachable = isAxiosError(error) && (!error.response || error.response.status >= 500);
    const saved = isUnreachable ? await findSavedReceipt(matches) : undefined;
    if (saved) return saved;
    throw error;
  }
}

export async function getReceiptRequest(businessId: string, receiptId: string): Promise<Receipt> {
  return getReceipt(`/businesses/${businessId}/receipts/${receiptId}`, (receipt) => receipt._id === receiptId);
}

export async function getReceiptByClientIdRequest(businessId: string, clientReceiptId: string): Promise<Receipt> {
  return getReceipt(
    `/businesses/${businessId}/receipts/by-client-id/${clientReceiptId}`,
    (receipt) => receipt.clientReceiptId === clientReceiptId
  );
}

// 'owed' is for sales that are not fully paid yet.
export type PaymentFilter = PaymentMethod | 'owed';

export interface PaymentSummary {
  saleCount: number;
  amountMinor: number; // Money that came in with these sales. For 'owed': still to be paid
  debtsPaidMinor: number; // Paid the same way in the same days, for sales on credit
}

export interface ListReceiptsParams {
  from?: string;
  to?: string;
  search?: string;
  missingCost?: 1;
  payment?: PaymentFilter;
  page?: number;
  limit?: number;
}

export interface ListReceiptsResponse {
  receipts: Receipt[];
  total: number;
  page: number;
  limit: number;
  // Only with a payment filter. Missing on a server from before the filter.
  paymentSummary?: PaymentSummary;
  // Set when this is a copy saved on the device, not a live answer.
  savedAt?: string;
}

export async function listReceiptsRequest(businessId: string, params: ListReceiptsParams): Promise<ListReceiptsResponse> {
  const { data, headers } = await apiClient.get<{ data: ListReceiptsResponse }>(`/businesses/${businessId}/receipts`, { params });
  return { ...data.data, savedAt: headers['x-saved-at'] };
}

// One cost for each item, or null when it is not known.
export async function updateReceiptCostsRequest(businessId: string, receiptId: string, costs: (number | null)[]): Promise<Receipt> {
  const { data } = await apiClient.patch<{ data: Receipt }>(`/businesses/${businessId}/receipts/${receiptId}/costs`, { costs });
  return data.data;
}

export async function voidReceiptRequest(businessId: string, receiptId: string): Promise<Receipt> {
  const { data } = await apiClient.patch<{ data: Receipt }>(`/businesses/${businessId}/receipts/${receiptId}/void`);
  return data.data;
}
export async function restoreReceiptRequest(businessId: string, receiptId: string): Promise<Receipt> {
  const { data } = await apiClient.patch<{ data: Receipt }>(`/businesses/${businessId}/receipts/${receiptId}/restore`);
  return data.data;
}