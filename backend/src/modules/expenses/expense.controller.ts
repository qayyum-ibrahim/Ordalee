import { Response } from 'express';
import { isValidObjectId } from 'mongoose';
import { Expense, EXPENSE_CATEGORIES } from './models/Expense.model';
import { sendSuccess, sendError } from '../../shared/utils/response';
import { BusinessScopedRequest } from '../business/middleware/requireBusinessOwnership';

const PAGE_SIZE = 30;
const MAX_AMOUNT_MINOR = 1_000_000_000_000;
const MAX_NOTE_LENGTH = 200;

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;
}

export async function listExpenses(req: BusinessScopedRequest, res: Response) {
  const query = { businessId: req.business!._id, removedAt: { $exists: false } };
  const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10) || 1);
  const [expenses, total] = await Promise.all([
    Expense.find(query).sort({ clientCreatedAt: -1, _id: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE),
    Expense.countDocuments(query),
  ]);
  return sendSuccess(res, { expenses, total, page, limit: PAGE_SIZE });
}

export async function createExpense(req: BusinessScopedRequest, res: Response) {
  const businessId = req.business!._id;
  const { clientExpenseId, category, note, amountMinor, clientCreatedAt } = req.body as Record<string, unknown>;

  if (typeof clientExpenseId !== 'string' || !clientExpenseId || clientExpenseId.length > 64) {
    return sendError(res, 'VALIDATION_ERROR', 'clientExpenseId is required.');
  }
  if (typeof amountMinor !== 'number' || !Number.isInteger(amountMinor) || amountMinor < 1 || amountMinor > MAX_AMOUNT_MINOR) {
    return sendError(res, 'VALIDATION_ERROR', 'Enter an amount above zero.');
  }
  const spentOn = EXPENSE_CATEGORIES.find((option) => option === category);
  if (!spentOn) return sendError(res, 'VALIDATION_ERROR', 'Choose what the money was for.');
  const spentAt = typeof clientCreatedAt === 'string' ? new Date(clientCreatedAt) : null;
  if (!spentAt || Number.isNaN(spentAt.getTime())) return sendError(res, 'VALIDATION_ERROR', 'clientCreatedAt is required.');

  // A retried sync sends the same id again.
  const existing = await Expense.findOne({ businessId, clientExpenseId });
  if (existing) return sendSuccess(res, existing, 'Expense already saved.');

  try {
    const expense = await Expense.create({
      businessId, clientExpenseId, category: spentOn, amountMinor, clientCreatedAt: spentAt,
      note: typeof note === 'string' && note.trim() ? note.trim().slice(0, MAX_NOTE_LENGTH) : undefined,
    });
    return sendSuccess(res, expense, 'Expense saved.', 201);
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
    return sendSuccess(res, await Expense.findOne({ businessId, clientExpenseId }), 'Expense already saved.');
  }
}

export async function removeExpense(req: BusinessScopedRequest, res: Response) {
  const notFound = () => sendError(res, 'NOT_FOUND', 'Expense not found.', 404);
  if (!isValidObjectId(req.params.id)) return notFound();
  const expense = await Expense.findOneAndUpdate(
    { _id: req.params.id, businessId: req.business!._id },
    { $set: { removedAt: new Date() } }
  );
  return expense ? sendSuccess(res, null, 'Expense removed.') : notFound();
}
