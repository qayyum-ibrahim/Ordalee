import Dexie, { Table } from 'dexie';
import type { ExpenseCategory } from '@/features/profit/api/expensesApi';
import { CreateReceiptInput, PaymentMethod } from '@/features/receipts/api/receiptsApi';

export type SyncStatus = 'pending' | 'syncing' | 'failed';

export interface PendingReceipt {
  clientReceiptId: string; // primary key — same value used as the server's idempotency key
  businessId: string;
  input: CreateReceiptInput;
  provisionalReceiptNumber: string;
  syncStatus: SyncStatus;
  attempts: number;
  lastError?: string;
  createdAt: string;
}

// A product added on this device that the server doesn't have yet.
export interface PendingProduct {
  clientProductId: string; // primary key
  businessId: string;
  name: string;
  priceMinor: number;
  costMinor?: number;
}

// A debt or a payment made on this device. Kept until the server's customer
// list is known to include it, so a balance is never missing one or counting
// it twice.
export interface CreditChange {
  id: string; // primary key: the clientReceiptId or clientPaymentId
  businessId: string;
  kind: 'credit' | 'payment';
  customerId?: string;
  customerName: string;
  customerPhone: string;
  amountMinor: number;
  method: PaymentMethod;
  clientCreatedAt: string;
  syncedAt?: string; // The server's time. Missing while it waits to sync
}

// A sale or an expense recorded on this device, as it changes the profit.
// Kept until the server's totals are known to include it, so today's result
// is right with no internet and nothing is counted twice.
export interface ResultChange {
  id: string; // primary key: the clientReceiptId or clientExpenseId
  businessId: string;
  kind: 'sale' | 'expense';
  at: string; // When it happened
  salesMinor: number;
  taxMinor: number;
  costMinor: number;
  expensesMinor: number;
  itemCount: number;
  missingCostCount: number;
  category?: ExpenseCategory;
  note?: string;
  syncedAt?: string; // The server's time. Missing while it waits to sync
}

export interface CachedSequence {
  businessId: string; // primary key
  receiptPrefix: string;
  lastKnownSequence: number;
}

class OrdaleeDB extends Dexie {
  pendingReceipts!: Table<PendingReceipt, string>;
  cachedSequences!: Table<CachedSequence, string>;
  pendingProducts!: Table<PendingProduct, string>;
  creditChanges!: Table<CreditChange, string>;
  resultChanges!: Table<ResultChange, string>;

  constructor() {
    super('ordalee-offline');
    this.version(1).stores({
      pendingReceipts: 'clientReceiptId, businessId, syncStatus',
      cachedSequences: 'businessId',
    });
    // Adds a table. Receipts already waiting on the device are kept.
    this.version(2).stores({ pendingProducts: 'clientProductId, businessId' });
    this.version(3).stores({ creditChanges: 'id, businessId' });
    this.version(4).stores({ resultChanges: 'id, businessId' });
  }
}

export const offlineDb = new OrdaleeDB();