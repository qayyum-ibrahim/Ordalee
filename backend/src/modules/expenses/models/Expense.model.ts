import { Schema, model, Document, Types } from 'mongoose';

export const EXPENSE_CATEGORIES = ['transport', 'fuel', 'data', 'rent', 'staff', 'packaging', 'other'] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

// Money spent on running the business. Goods bought to sell do not belong
// here: their cost is counted when they are sold.
export interface IExpense extends Document {
  businessId: Types.ObjectId;
  clientExpenseId: string; // UUID made on the device, so a retried sync counts it once
  category: ExpenseCategory;
  note?: string;
  amountMinor: number;
  clientCreatedAt: Date; // The day it was spent
  removedAt?: Date; // Kept, so a late retry can't bring it back
  createdAt: Date;
  updatedAt: Date;
}

const expenseSchema = new Schema<IExpense>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    clientExpenseId: { type: String, required: true },
    category: { type: String, enum: EXPENSE_CATEGORIES, required: true },
    note: { type: String, trim: true },
    amountMinor: { type: Number, required: true, min: 1 },
    clientCreatedAt: { type: Date, required: true },
    removedAt: { type: Date },
  },
  { timestamps: true }
);

expenseSchema.index({ businessId: 1, clientExpenseId: 1 }, { unique: true });
expenseSchema.index({ businessId: 1, clientCreatedAt: -1 });

export const Expense = model<IExpense>('Expense', expenseSchema);
