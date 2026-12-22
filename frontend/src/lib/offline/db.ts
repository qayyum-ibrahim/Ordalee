import Dexie, { Table } from 'dexie';
import { CreateReceiptInput } from '@/features/receipts/api/receiptsApi';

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

  constructor() {
    super('ordalee-offline');
    this.version(1).stores({
      pendingReceipts: 'clientReceiptId, businessId, syncStatus',
      cachedSequences: 'businessId',
    });
    // Adds a table. Receipts already waiting on the device are kept.
    this.version(2).stores({ pendingProducts: 'clientProductId, businessId' });
  }
}

export const offlineDb = new OrdaleeDB();