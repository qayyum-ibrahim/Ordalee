import { apiClient } from '@/lib/services/apiClient';

export type ExpenseCategory = 'transport' | 'fuel' | 'data' | 'rent' | 'staff' | 'packaging' | 'other';

export const EXPENSE_CATEGORIES: { value: ExpenseCategory; label: string }[] = [
  { value: 'transport', label: 'Transport' },
  { value: 'fuel', label: 'Fuel' },
  { value: 'data', label: 'Data and airtime' },
  { value: 'rent', label: 'Rent' },
  { value: 'staff', label: 'Staff pay' },
  { value: 'packaging', label: 'Packaging' },
  { value: 'other', label: 'Other' },
];

export const EXPENSE_LABEL = Object.fromEntries(
  EXPENSE_CATEGORIES.map((category) => [category.value, category.label])
) as Record<ExpenseCategory, string>;

export interface ExpenseInput {
  category: ExpenseCategory;
  note?: string;
  amountMinor: number;
  clientCreatedAt: string;
}

export interface Expense extends ExpenseInput {
  _id: string;
  clientExpenseId: string;
  createdAt: string;
}

export interface ExpenseList {
  expenses: Expense[];
  total: number;
  page: number;
  limit: number;
  // Set when this is a copy saved on the device, not a live answer.
  savedAt?: string;
}

export async function listExpensesRequest(businessId: string, page: number): Promise<ExpenseList> {
  const { data, headers } = await apiClient.get<{ data: ExpenseList }>(`/businesses/${businessId}/expenses`, { params: { page } });
  return { ...data.data, savedAt: headers['x-saved-at'] };
}

export async function createExpenseRequest(businessId: string, input: ExpenseInput & { clientExpenseId: string }): Promise<Expense> {
  const { data } = await apiClient.post<{ data: Expense }>(`/businesses/${businessId}/expenses`, input);
  return data.data;
}

export async function removeExpenseRequest(businessId: string, expenseId: string): Promise<void> {
  await apiClient.delete(`/businesses/${businessId}/expenses/${expenseId}`);
}
