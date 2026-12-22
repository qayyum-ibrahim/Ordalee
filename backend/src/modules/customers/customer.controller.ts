import { Response } from 'express';
import { isValidObjectId } from 'mongoose';
import { Customer, ICustomer } from './models/Customer.model';
import { Payment } from './models/Payment.model';
import { getBalances, withOwed } from './services/balances';
import { MAX_CUSTOMER_NAME, resolveCustomer } from './services/resolveCustomer';
import { PaymentMethod, Receipt } from '../receipts/models/Receipt.model';
import { cleanName, nameKey } from '../../shared/utils/name';
import { normalizePhone } from '../../shared/utils/phone';
import { sendSuccess, sendError } from '../../shared/utils/response';
import { BusinessScopedRequest } from '../business/middleware/requireBusinessOwnership';

const MAX_AMOUNT_MINOR = 1_000_000_000_000;
const PAYMENT_METHODS: PaymentMethod[] = ['cash', 'transfer', 'pos', 'other'];

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;
}

const toResponse = (customer: ICustomer, owedMinor: number) => ({
  _id: customer._id, name: customer.name, phone: customer.phone, owedMinor,
});

const notFound = (res: Response) => sendError(res, 'NOT_FOUND', 'Customer not found.', 404);

export async function listCustomers(req: BusinessScopedRequest, res: Response) {
  const businessId = req.business!._id;
  // Taken before reading: anything saved after this moment may be missing
  // from the answer, and the device keeps counting it by itself.
  const asOf = new Date();
  const [customers, balances] = await Promise.all([Customer.find({ businessId }), getBalances(businessId)]);
  return sendSuccess(res, {
    asOf,
    customers: customers.map((customer) => toResponse(customer, balances.get(customer._id.toString()) ?? 0)),
  });
}

export async function getCustomer(req: BusinessScopedRequest, res: Response) {
  const businessId = req.business!._id;
  const asOf = new Date();
  const customer = isValidObjectId(req.params.id) ? await Customer.findOne({ _id: req.params.id, businessId }) : null;
  if (!customer) return notFound(res);

  const [receipts, payments, balances] = await Promise.all([
    Receipt.find({ businessId, customerId: customer._id, creditMinor: { $gt: 0 } }).sort({ clientCreatedAt: -1 }),
    Payment.find({ businessId, customerId: customer._id }).sort({ clientCreatedAt: -1 }),
    getBalances(businessId),
  ]);
  return sendSuccess(res, {
    asOf,
    customer: toResponse(customer, balances.get(customer._id.toString()) ?? 0),
    receipts: await withOwed(businessId, receipts),
    payments,
  });
}

export async function updateCustomer(req: BusinessScopedRequest, res: Response) {
  const { name, phone } = req.body as { name?: unknown; phone?: unknown };
  const cleaned = typeof name === 'string' ? cleanName(name) : '';
  if (!cleaned || cleaned.length > MAX_CUSTOMER_NAME) return sendError(res, 'VALIDATION_ERROR', 'Enter the customer name.');
  const normalized = typeof phone === 'string' && phone.trim() ? normalizePhone(phone) : '';
  if (normalized === null) return sendError(res, 'VALIDATION_ERROR', 'Enter a valid phone number, or leave it empty.');
  if (!isValidObjectId(req.params.id)) return notFound(res);

  try {
    const customer = await Customer.findOneAndUpdate(
      { _id: req.params.id, businessId: req.business!._id },
      { $set: { name: cleaned, nameKey: nameKey(cleaned), phone: normalized } },
      { returnDocument: 'after' }
    );
    return customer ? sendSuccess(res, null, 'Customer saved.') : notFound(res);
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
    return sendError(res, 'CUSTOMER_EXISTS', 'You already have a customer with this name and phone number.', 409);
  }
}

export async function createPayment(req: BusinessScopedRequest, res: Response) {
  const businessId = req.business!._id;
  const { clientPaymentId, customerId, customerName, customerPhone, amountMinor, method, clientCreatedAt } = req.body as Record<string, unknown>;

  if (typeof clientPaymentId !== 'string' || !clientPaymentId || clientPaymentId.length > 64) {
    return sendError(res, 'VALIDATION_ERROR', 'clientPaymentId is required.');
  }
  if (typeof amountMinor !== 'number' || !Number.isInteger(amountMinor) || amountMinor < 1 || amountMinor > MAX_AMOUNT_MINOR) {
    return sendError(res, 'VALIDATION_ERROR', 'Enter an amount above zero.');
  }
  const paidBy = PAYMENT_METHODS.find((option) => option === method);
  if (!paidBy) return sendError(res, 'VALIDATION_ERROR', 'Choose how they paid.');
  const paidAt = typeof clientCreatedAt === 'string' ? new Date(clientCreatedAt) : null;
  if (!paidAt || Number.isNaN(paidAt.getTime())) return sendError(res, 'VALIDATION_ERROR', 'clientCreatedAt is required.');

  // A retried sync sends the same id again. The money was paid once.
  const existing = await Payment.findOne({ businessId, clientPaymentId });
  if (existing) return sendSuccess(res, existing, 'Payment already saved.');

  const customer = await resolveCustomer(businessId, { customerId, name: customerName, phone: customerPhone });
  if (!customer) return notFound(res);

  // More than the balance is accepted: two phones can record payments with
  // no internet, and the seller did receive the money.
  try {
    const payment = await Payment.create({
      businessId, customerId: customer._id, clientPaymentId, amountMinor, method: paidBy, clientCreatedAt: paidAt,
    });
    return sendSuccess(res, payment, 'Payment saved.', 201);
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
    return sendSuccess(res, await Payment.findOne({ businessId, clientPaymentId }), 'Payment already saved.');
  }
}

export async function cancelPayment(req: BusinessScopedRequest, res: Response) {
  const businessId = req.business!._id;
  if (!isValidObjectId(req.params.id)) return sendError(res, 'NOT_FOUND', 'Payment not found.', 404);
  // Cancelling again keeps the first date.
  await Payment.updateOne({ _id: req.params.id, businessId, cancelledAt: { $exists: false } }, { $set: { cancelledAt: new Date() } });
  const payment = await Payment.findOne({ _id: req.params.id, businessId });
  return payment ? sendSuccess(res, payment, 'Payment cancelled.') : sendError(res, 'NOT_FOUND', 'Payment not found.', 404);
}
