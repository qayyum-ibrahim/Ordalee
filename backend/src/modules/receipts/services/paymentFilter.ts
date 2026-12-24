import type { QueryFilter, Types } from 'mongoose';
import { Customer } from '../../customers/models/Customer.model';
import { Payment } from '../../customers/models/Payment.model';
import { withOwed } from '../../customers/services/balances';
import { IReceipt, PaymentMethod, Receipt } from '../models/Receipt.model';

const METHODS: PaymentMethod[] = ['cash', 'transfer', 'pos', 'other'];

// 'owed' is for sales that are not fully paid yet.
export type PaymentFilter = PaymentMethod | 'owed';

export function isPaymentFilter(value: unknown): value is PaymentFilter {
  return value === 'owed' || METHODS.includes(value as PaymentMethod);
}

export interface PaymentSummary {
  saleCount: number;
  // Money that came in with these sales. For 'owed': what is still to be paid.
  amountMinor: number;
  // Paid this way in the same days, towards sales on credit.
  debtsPaidMinor: number;
}

interface Search {
  dates?: { $gte?: Date; $lte?: Date };
  text?: RegExp;
}

type SalesQuery = QueryFilter<IReceipt>;

// Sales where some money was paid this way on the day. A sale taken fully on
// credit has a payment method too, but no money came in, so it is left out.
export function paidWith(method: PaymentMethod): SalesQuery {
  return {
    status: 'completed',
    paymentMethod: method,
    $expr: { $lt: [{ $ifNull: ['$creditMinor', 0] }, { $max: ['$totalMinor', 1] }] },
  };
}

async function sumDebtsPaid(businessId: Types.ObjectId, method: PaymentMethod, { dates, text }: Search): Promise<number> {
  const customerIds = text ? await Customer.find({ businessId, name: text }).distinct('_id') : undefined;
  const [row] = await Payment.aggregate<{ sum: number }>([
    {
      $match: {
        businessId, method, cancelledAt: { $exists: false },
        ...(dates ? { clientCreatedAt: dates } : {}),
        ...(customerIds ? { customerId: { $in: customerIds } } : {}),
      },
    },
    { $group: { _id: null, sum: { $sum: '$amountMinor' } } },
  ]);
  return row?.sum ?? 0;
}

// `query` is the list's own query, so the totals always match the list.
export async function summarizePaidWith(businessId: Types.ObjectId, method: PaymentMethod, query: SalesQuery, search: Search): Promise<PaymentSummary> {
  const [[row], debtsPaidMinor] = await Promise.all([
    Receipt.aggregate<{ saleCount: number; amountMinor: number }>([
      { $match: query },
      {
        $group: {
          _id: null,
          saleCount: { $sum: 1 },
          amountMinor: { $sum: { $subtract: ['$totalMinor', { $ifNull: ['$creditMinor', 0] }] } },
        },
      },
    ]),
    sumDebtsPaid(businessId, method, search),
  ]);
  return { saleCount: row?.saleCount ?? 0, amountMinor: row?.amountMinor ?? 0, debtsPaidMinor };
}

// What is owed is added up from payments and never stored, so these are
// worked out first and split into pages after.
export async function listOwed(businessId: Types.ObjectId, query: SalesQuery) {
  const credits = await Receipt.find({ ...query, status: 'completed', creditMinor: { $gt: 0 } }).sort({ clientCreatedAt: -1 });
  const receipts = (await withOwed(businessId, credits)).filter((receipt) => receipt.owedMinor > 0);
  const summary: PaymentSummary = {
    saleCount: receipts.length,
    amountMinor: receipts.reduce((sum, receipt) => sum + receipt.owedMinor, 0),
    debtsPaidMinor: 0,
  };
  return { receipts, summary };
}
