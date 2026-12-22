import { isValidObjectId, Types } from 'mongoose';
import { Customer, ICustomer } from '../models/Customer.model';
import { cleanName, nameKey } from '../../../shared/utils/name';
import { normalizePhone } from '../../../shared/utils/phone';

export const MAX_CUSTOMER_NAME = 100;

export interface CustomerRef {
  customerId?: unknown;
  name?: unknown;
  phone?: unknown;
}

// Finds the customer a sale or payment belongs to, or adds them. A device
// with no internet can't know the id of a new customer, so it sends the name
// and phone. Keep in step with findCustomer in the frontend.
// Returns null only when there is no usable id and no name.
export async function resolveCustomer(businessId: Types.ObjectId, ref: CustomerRef): Promise<ICustomer | null> {
  if (typeof ref.customerId === 'string' && isValidObjectId(ref.customerId)) {
    const known = await Customer.findOne({ _id: ref.customerId, businessId });
    if (known) return known;
  }

  const name = typeof ref.name === 'string' ? cleanName(ref.name).slice(0, MAX_CUSTOMER_NAME) : '';
  if (!name) return null;
  const key = nameKey(name);
  const phone = typeof ref.phone === 'string' ? normalizePhone(ref.phone) ?? '' : '';

  // No phone given, and only one person has this name: it is them.
  if (!phone) {
    const sameName = await Customer.find({ businessId, nameKey: key }).limit(2);
    if (sameName.length === 1) return sameName[0];
  }

  const identity = { businessId, nameKey: key, phone };
  try {
    return await Customer.findOneAndUpdate(identity, { $setOnInsert: { name } }, { upsert: true, returnDocument: 'after' });
  } catch (error) {
    // Two requests added the same person at the same moment.
    if ((error as { code?: number }).code !== 11000) throw error;
    return Customer.findOne(identity);
  }
}
