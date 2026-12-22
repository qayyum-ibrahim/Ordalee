import { Schema, model, Document, Types } from 'mongoose';
import type { PaymentMethod } from '../../receipts/models/Receipt.model';

// Money a customer paid towards what they owe. Never edited or deleted: a
// mistake is cancelled and stays in the history.
export interface IPayment extends Document {
  businessId: Types.ObjectId;
  customerId: Types.ObjectId;
  clientPaymentId: string; // UUID made on the device, so a retried sync counts it once
  amountMinor: number;
  method: PaymentMethod;
  clientCreatedAt: Date;
  cancelledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
    clientPaymentId: { type: String, required: true },
    amountMinor: { type: Number, required: true, min: 1 },
    method: { type: String, enum: ['cash', 'transfer', 'pos', 'other'], default: 'cash', required: true },
    clientCreatedAt: { type: Date, required: true },
    cancelledAt: { type: Date },
  },
  { timestamps: true }
);

paymentSchema.index({ businessId: 1, clientPaymentId: 1 }, { unique: true });
paymentSchema.index({ businessId: 1, customerId: 1 });

export const Payment = model<IPayment>('Payment', paymentSchema);
