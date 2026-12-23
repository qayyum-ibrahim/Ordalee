import { Schema, model, Document, Types } from 'mongoose';

// Something a business sells often. It only fills in a receipt faster:
// receipts keep their own copy of the name and price, so changing or
// removing a product never changes an old receipt.
export interface IProduct extends Document {
  businessId: Types.ObjectId;
  clientProductId: string; // UUID made on the device, so a retried sync adds it once
  name: string;
  nameKey: string; // See productNameKey
  priceMinor: number; // integers in kobo, never a float
  costMinor?: number; // What one costs the seller. Missing = not known
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    clientProductId: { type: String, required: true },
    name: { type: String, required: true },
    nameKey: { type: String, required: true },
    priceMinor: { type: Number, required: true, min: 1 },
    costMinor: { type: Number, min: 0 },
  },
  { timestamps: true }
);

productSchema.index({ businessId: 1, nameKey: 1 }, { unique: true });
productSchema.index({ businessId: 1, clientProductId: 1 }, { unique: true });

export const Product = model<IProduct>('Product', productSchema);
