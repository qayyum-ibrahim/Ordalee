import { apiClient } from '@/lib/services/apiClient';
import { PaymentMethod, Receipt } from '@/features/receipts/api/receiptsApi';

export interface ServerCustomer {
  _id: string;
  name: string;
  phone: string; // '' when not given
  owedMinor: number; // Below 0: paid in advance
}

export interface CustomerList {
  // Everything saved on the server up to this moment is counted.
  asOf: string;
  customers: ServerCustomer[];
  // Set when this is a copy saved on the device, not a live answer.
  savedAt?: string;
}

export interface Payment {
  _id: string;
  clientPaymentId: string;
  amountMinor: number;
  method: PaymentMethod;
  clientCreatedAt: string;
  createdAt: string;
  cancelledAt?: string;
}

export interface CustomerDetail {
  receipts: Receipt[];
  payments: Payment[];
  savedAt?: string;
}

export interface CreatePaymentInput {
  clientPaymentId: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  amountMinor: number;
  method: PaymentMethod;
  clientCreatedAt: string;
}

export async function listCustomersRequest(businessId: string): Promise<CustomerList> {
  const { data, headers } = await apiClient.get<{ data: CustomerList }>(`/businesses/${businessId}/customers`);
  return { ...data.data, savedAt: headers['x-saved-at'] };
}

export async function getCustomerRequest(businessId: string, customerId: string): Promise<CustomerDetail> {
  const { data, headers } = await apiClient.get<{ data: CustomerDetail }>(`/businesses/${businessId}/customers/${customerId}`);
  return { ...data.data, savedAt: headers['x-saved-at'] };
}

export async function updateCustomerRequest(businessId: string, customerId: string, input: { name: string; phone: string }): Promise<void> {
  await apiClient.patch(`/businesses/${businessId}/customers/${customerId}`, input);
}

export async function createPaymentRequest(businessId: string, input: CreatePaymentInput): Promise<Payment> {
  const { data } = await apiClient.post<{ data: Payment }>(`/businesses/${businessId}/payments`, input);
  return data.data;
}

export async function cancelPaymentRequest(businessId: string, paymentId: string): Promise<void> {
  await apiClient.patch(`/businesses/${businessId}/payments/${paymentId}/cancel`);
}
