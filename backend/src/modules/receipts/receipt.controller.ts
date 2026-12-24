import { isValidObjectId } from 'mongoose';
import { calculateCosts, isValidCost } from './services/costs';
import { Response } from 'express';
import { IReceipt, Receipt } from './models/Receipt.model';
import { withOwed } from '../customers/services/balances';
import { resolveCustomer } from '../customers/services/resolveCustomer';
import { isPaymentFilter, listOwed, paidWith, summarizePaidWith } from './services/paymentFilter';
import { getNextReceiptNumber } from './services/generateReceiptNumber';
import { calculateLineTotal, calculateReceiptTotals } from './services/calculateReceiptTotals';
import { sendSuccess, sendError } from '../../shared/utils/response';
import { BusinessScopedRequest } from '../business/middleware/requireBusinessOwnership';

interface ReceiptItemInput {
  name: string;
  quantity: number;
  costMinor?: number;
  unitPriceMinor: number;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function sendReceipt(req: BusinessScopedRequest, res: Response, receipt: IReceipt, message?: string, status = 200) {
  const [withBalance] = await withOwed(req.business!._id, [receipt]);
  return sendSuccess(res, withBalance, message, status);
}

export async function createReceipt(req: BusinessScopedRequest, res: Response) {
  const business = req.business!;
  const {
    clientReceiptId,
    customerName,
    items,
    discountType,
    discountValue,
    notes,
    paymentMethod,
    clientCreatedAt,
    paidNowMinor,
    customerId,
    customerPhone,
  } = req.body as {
    clientReceiptId?: string;
    customerName?: string;
    items?: ReceiptItemInput[];
    discountType?: 'flat' | 'percentage';
    discountValue?: number;
    notes?: string;
    paymentMethod?: 'cash' | 'transfer' | 'pos' | 'other';
    clientCreatedAt?: string;
    paidNowMinor?: number; // Missing = paid in full
    customerId?: string;
    customerPhone?: string;
  };

  if (!clientReceiptId) return sendError(res, 'VALIDATION_ERROR', 'clientReceiptId is required.');
  if (!clientCreatedAt) return sendError(res, 'VALIDATION_ERROR', 'clientCreatedAt is required.');
  if (!items || items.length === 0) return sendError(res, 'VALIDATION_ERROR', 'At least one item is required.');
  for (const item of items) {
    const isValidQuantity = Number.isFinite(item.quantity) && item.quantity > 0;
    const isValidPrice = Number.isFinite(item.unitPriceMinor) && item.unitPriceMinor >= 0;
    if (!item.name?.trim() || !isValidQuantity || !isValidPrice) {
      return sendError(res, 'VALIDATION_ERROR', 'Each item needs a name, a quantity above 0, and a price that is not negative.');
    }
    if (item.costMinor !== undefined && !isValidCost(item.costMinor)) {
      return sendError(res, 'VALIDATION_ERROR', 'A cost must be zero or more.');
    }
  }

  const isCredit = paidNowMinor !== undefined;
  if (isCredit && (!Number.isInteger(paidNowMinor) || paidNowMinor < 0)) {
    return sendError(res, 'VALIDATION_ERROR', 'The amount paid must be zero or more.');
  }
  if (isCredit && !(typeof customerName === 'string' && customerName.trim())) {
    return sendError(res, 'VALIDATION_ERROR', 'A sale on credit needs a customer name.');
  }

  // Idempotency: a retried offline sync sends the same clientReceiptId.
  // Return the existing receipt instead of creating a duplicate for one
  // real-world sale.
  const existing = await Receipt.findOne({ businessId: business._id.toString(), clientReceiptId });
  if (existing) {
    return sendReceipt(req, res, existing, 'Receipt already exists.');
  }

  const computedItems = items.map((item) => ({
    name: item.name,
    quantity: item.quantity,
    unitPriceMinor: item.unitPriceMinor,
    subtotalMinor: calculateLineTotal(item.quantity, item.unitPriceMinor),
    costMinor: item.costMinor,
  }));

  const totals = calculateReceiptTotals(computedItems, discountType, discountValue, business.taxPercentage);
  const creditMinor = isCredit ? Math.max(0, totals.totalMinor - paidNowMinor) : 0;
  const customer = creditMinor > 0
    ? await resolveCustomer(business._id, { customerId, name: customerName, phone: customerPhone })
    : null;
  const receiptNumber = await getNextReceiptNumber(business._id.toString().toString());

  const receipt = await Receipt.create({
    businessId: business._id.toString(),
    clientReceiptId,
    receiptNumber,
    customerName,
    customerId: customer?._id,
    items: computedItems,
    ...totals,
    ...calculateCosts(computedItems),
    creditMinor,
    discountType,
    discountValue,
    taxPercentage: business.taxPercentage,
    notes,
    paymentMethod: paymentMethod || 'cash',
    status: 'completed',
    createdOffline: false, // the offline-queue milestone will set this from the client
    clientCreatedAt: new Date(clientCreatedAt),
  });

  return sendReceipt(req, res, receipt, 'Receipt created.', 201);
}

export async function listReceipts(req: BusinessScopedRequest, res: Response) {
  const business = req.business!;
  const { from, to, search, missingCost, payment, page = '1', limit = '20' } = req.query as Record<string, string>;

  if (payment !== undefined && !isPaymentFilter(payment)) {
    return sendError(res, 'VALIDATION_ERROR', 'Choose cash, transfer, pos, other or owed.');
  }

  const query: Record<string, unknown> = { businessId: business._id };
  const dates = from || to ? { ...(from ? { $gte: new Date(from) } : {}), ...(to ? { $lte: new Date(to) } : {}) } : undefined;
  if (dates) query.clientCreatedAt = dates;
  const text = search ? new RegExp(escapeRegex(search), 'i') : undefined;
  if (text) query.$or = [{ customerName: text }, { receiptNumber: text }];

  if (missingCost) {
    query.status = 'completed';
    // Missing on sales from before costs existed.
    query.missingCostCount = { $ne: 0 };
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

  const skip = (pageNum - 1) * limitNum;

  if (payment === 'owed') {
    const { receipts, summary } = await listOwed(business._id, query);
    return sendSuccess(res, {
      receipts: receipts.slice(skip, skip + limitNum), total: receipts.length, page: pageNum, limit: limitNum, paymentSummary: summary,
    });
  }
  if (payment) Object.assign(query, paidWith(payment));

  const [receipts, total, paymentSummary] = await Promise.all([
    Receipt.find(query).sort({ clientCreatedAt: -1 }).skip(skip).limit(limitNum),
    Receipt.countDocuments(query),
    payment ? summarizePaidWith(business._id, payment, query, { dates, text }) : undefined,
  ]);

  return sendSuccess(res, { receipts: await withOwed(business._id, receipts), total, page: pageNum, limit: limitNum, paymentSummary });
}

export async function getReceipt(req: BusinessScopedRequest, res: Response) {
  const receipt = await Receipt.findOne({ _id: req.params.id, businessId: req.business!._id });
  if (!receipt) return sendError(res, 'NOT_FOUND', 'Receipt not found.', 404);
  return sendReceipt(req, res, receipt);
}

export async function getReceiptByClientId(req: BusinessScopedRequest, res: Response) {
  const receipt = await Receipt.findOne({ businessId: req.business!._id.toString(), clientReceiptId: req.params.clientReceiptId });
  if (!receipt) return sendError(res, 'NOT_FOUND', 'Receipt not found.', 404);
  return sendReceipt(req, res, receipt);
}

// Fills in costs that were not known when the sale was made.
export async function updateReceiptCosts(req: BusinessScopedRequest, res: Response) {
  const costs: unknown = req.body?.costs;
  const receipt = isValidObjectId(req.params.id)
    ? await Receipt.findOne({ _id: req.params.id, businessId: req.business!._id })
    : null;
  if (!receipt) return sendError(res, 'NOT_FOUND', 'Receipt not found.', 404);
  if (!Array.isArray(costs) || costs.length !== receipt.items.length || !costs.every((cost) => cost === null || isValidCost(cost))) {
    return sendError(res, 'VALIDATION_ERROR', 'Send one cost for each item, zero or more, or null when it is not known.');
  }

  receipt.items.forEach((item, i) => { item.costMinor = costs[i] ?? undefined; });
  Object.assign(receipt, calculateCosts(receipt.items));
  await receipt.save();
  return sendReceipt(req, res, receipt, 'Costs saved.');
}

export async function voidReceipt(req: BusinessScopedRequest, res: Response) {
  const receipt = await Receipt.findOneAndUpdate(
    { _id: req.params.id, businessId: req.business!._id.toString() },
    { status: 'void', voidedAt: new Date() },
    { returnDocument: 'after' }
  );
  if (!receipt) return sendError(res, 'NOT_FOUND', 'Receipt not found.', 404);
  return sendReceipt(req, res, receipt, 'Receipt voided.');
}

export async function restoreReceipt(req: BusinessScopedRequest, res: Response) {
  const receipt = await Receipt.findOneAndUpdate(
    { _id: req.params.id, businessId: req.business!._id.toString() },
    { status: 'completed', $unset: { voidedAt: 1 } },
    { returnDocument: 'after' }
  );
  if (!receipt) return sendError(res, 'NOT_FOUND', 'Receipt not found.', 404);
  return sendReceipt(req, res, receipt, 'Receipt restored.');
}