import { Types } from 'mongoose';
import { IReceipt, Receipt } from '../../receipts/models/Receipt.model';
import { Payment } from '../models/Payment.model';

async function sumByCustomer(rows: Promise<{ _id: Types.ObjectId; sum: number }[]>): Promise<Map<string, number>> {
  return new Map((await rows).map(({ _id, sum }) => [_id.toString(), sum]));
}

function sumPayments(businessId: Types.ObjectId, customerIds?: Types.ObjectId[]) {
  return sumByCustomer(Payment.aggregate([
    { $match: { businessId, cancelledAt: { $exists: false }, ...(customerIds ? { customerId: { $in: customerIds } } : {}) } },
    { $group: { _id: '$customerId', sum: { $sum: '$amountMinor' } } },
  ]));
}

// What each customer owes. Below zero means they have paid in advance.
export async function getBalances(businessId: Types.ObjectId): Promise<Map<string, number>> {
  const [credit, paid] = await Promise.all([
    sumByCustomer(Receipt.aggregate([
      { $match: { businessId, status: 'completed', creditMinor: { $gt: 0 } } },
      { $group: { _id: '$customerId', sum: { $sum: '$creditMinor' } } },
    ])),
    sumPayments(businessId),
  ]);
  const balances = new Map(credit);
  for (const [id, sum] of paid) balances.set(id, (balances.get(id) ?? 0) - sum);
  return balances;
}

// Payments clear the oldest debt first. `credits` must be oldest first.
export function allocatePayments(credits: { id: string; creditMinor: number }[], paidMinor: number): Map<string, number> {
  const owed = new Map<string, number>();
  let left = paidMinor;
  for (const { id, creditMinor } of credits) {
    const used = Math.min(left, creditMinor);
    left -= used;
    owed.set(id, creditMinor - used);
  }
  return owed;
}

// Adds what is still owed on each receipt today.
export async function withOwed(businessId: Types.ObjectId, receipts: IReceipt[]) {
  const customerIds = receipts.filter((receipt) => receipt.creditMinor > 0 && receipt.customerId).map((receipt) => receipt.customerId!);
  const owed = new Map<string, number>();

  if (customerIds.length > 0) {
    const [credits, paid] = await Promise.all([
      Receipt.find({ businessId, customerId: { $in: customerIds }, status: 'completed', creditMinor: { $gt: 0 } })
        .select('customerId creditMinor').sort({ clientCreatedAt: 1, _id: 1 }).lean(),
      sumPayments(businessId, customerIds),
    ]);
    const byCustomer = new Map<string, { id: string; creditMinor: number }[]>();
    for (const { _id, customerId, creditMinor } of credits) {
      const id = customerId!.toString();
      byCustomer.set(id, [...(byCustomer.get(id) ?? []), { id: _id.toString(), creditMinor }]);
    }
    for (const [id, list] of byCustomer) {
      for (const [receiptId, minor] of allocatePayments(list, paid.get(id) ?? 0)) owed.set(receiptId, minor);
    }
  }

  return receipts.map((receipt) => ({
    ...(typeof receipt.toObject === 'function' ? receipt.toObject() : receipt),
    owedMinor: owed.get(String(receipt._id)) ?? 0,
  }));
}
