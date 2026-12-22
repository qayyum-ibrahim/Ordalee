import { Schema, model, Document, Types } from 'mongoose';

// Someone who has bought on credit. A person is known by name and phone
// together, because the phone is optional and two people can share a name.
// What they owe is never stored: it is always added up from receipts and
// payments, so it can't drift from them.
export interface ICustomer extends Document {
  businessId: Types.ObjectId;
  name: string;
  nameKey: string;
  phone: string; // '' when not given
  createdAt: Date;
  updatedAt: Date;
}

const customerSchema = new Schema<ICustomer>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    name: { type: String, required: true },
    nameKey: { type: String, required: true },
    phone: { type: String, default: '' },
  },
  { timestamps: true }
);

customerSchema.index({ businessId: 1, nameKey: 1, phone: 1 }, { unique: true });

export const Customer = model<ICustomer>('Customer', customerSchema);
