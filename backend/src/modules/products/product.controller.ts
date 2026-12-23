import { Response } from 'express';
import { isValidObjectId } from 'mongoose';
import { Product, IProduct } from './models/Product.model';
import { cleanProductName, productNameKey } from './productName';
import { isValidCost } from '../receipts/services/costs';
import { Receipt } from '../receipts/models/Receipt.model';
import { sendSuccess, sendError } from '../../shared/utils/response';
import { BusinessScopedRequest } from '../business/middleware/requireBusinessOwnership';

const MAX_PRODUCTS = 500;
const MAX_NAME_LENGTH = 100;
const MAX_PRICE_MINOR = 1_000_000_000_000;
const SOLD_SINCE_DAYS = 90;

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;
}

interface ProductInput {
  name: string;
  priceMinor: number;
  costMinor?: number | null; // null = not known. Missing = leave as it is
}

function readProduct(body: { name?: unknown; priceMinor?: unknown; costMinor?: unknown } | undefined): ProductInput | null {
  const name = typeof body?.name === 'string' ? cleanProductName(body.name) : '';
  const priceMinor = body?.priceMinor;
  if (!name || name.length > MAX_NAME_LENGTH) return null;
  if (typeof priceMinor !== 'number' || !Number.isInteger(priceMinor) || priceMinor < 1 || priceMinor > MAX_PRICE_MINOR) return null;
  const costMinor = body?.costMinor;
  if (costMinor === undefined || costMinor === null) return { name, priceMinor, costMinor };
  if (!isValidCost(costMinor) || costMinor > MAX_PRICE_MINOR) return null;
  return { name, priceMinor, costMinor };
}

function toResponse(product: IProduct, timesSold = 0) {
  return {
    _id: product._id,
    clientProductId: product.clientProductId,
    name: product.name,
    priceMinor: product.priceMinor,
    costMinor: product.costMinor,
    timesSold,
  };
}

const invalidProduct = (res: Response) =>
  sendError(res, 'VALIDATION_ERROR', `A product needs a name of up to ${MAX_NAME_LENGTH} letters and a price above zero.`);
const nameTaken = (res: Response) => sendError(res, 'PRODUCT_EXISTS', 'You already have a product with this name.', 409);

// How many receipts each item name was on lately. Counted from the receipts,
// so voiding one or typing the name by hand is always reflected.
async function countRecentSales(businessId: unknown): Promise<Map<string, number>> {
  const since = new Date(Date.now() - SOLD_SINCE_DAYS * 24 * 60 * 60 * 1000);
  const rows = await Receipt.aggregate<{ _id: string; count: number }>([
    { $match: { businessId, status: 'completed', clientCreatedAt: { $gte: since } } },
    { $unwind: '$items' },
    { $group: { _id: '$items.name', count: { $sum: 1 } } },
  ]);
  // Names are matched here, not in MongoDB, whose lowercase only knows A to Z.
  const counts = new Map<string, number>();
  for (const { _id, count } of rows) {
    const key = productNameKey(_id);
    counts.set(key, (counts.get(key) ?? 0) + count);
  }
  return counts;
}

export async function listProducts(req: BusinessScopedRequest, res: Response) {
  const businessId = req.business!._id;
  const [products, sales] = await Promise.all([Product.find({ businessId }), countRecentSales(businessId)]);

  const result = products
    .map((product) => toResponse(product, sales.get(product.nameKey) ?? 0))
    .sort((a, b) => b.timesSold - a.timesSold || a.name.localeCompare(b.name));
  return sendSuccess(res, { products: result });
}

export async function createProduct(req: BusinessScopedRequest, res: Response) {
  const businessId = req.business!._id;
  const clientProductId: unknown = req.body?.clientProductId;
  if (typeof clientProductId !== 'string' || !clientProductId || clientProductId.length > 64) {
    return sendError(res, 'VALIDATION_ERROR', 'clientProductId is required.');
  }
  const input = readProduct(req.body);
  if (!input) return invalidProduct(res);

  // A retried sync sends the same id again.
  const existing = await Product.findOne({ businessId, clientProductId });
  if (existing) return sendSuccess(res, toResponse(existing), 'Product already exists.');

  if ((await Product.countDocuments({ businessId })) >= MAX_PRODUCTS) {
    return sendError(res, 'PRODUCT_LIMIT', `You can save up to ${MAX_PRODUCTS} products.`, 409);
  }

  try {
    const product = await Product.create({ businessId, clientProductId, ...input, costMinor: input.costMinor ?? undefined, nameKey: productNameKey(input.name) });
    return sendSuccess(res, toResponse(product), 'Product added.', 201);
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
    // The same request twice at once, or a name that is already used.
    const same = await Product.findOne({ businessId, clientProductId });
    return same ? sendSuccess(res, toResponse(same), 'Product already exists.') : nameTaken(res);
  }
}

export async function updateProduct(req: BusinessScopedRequest, res: Response) {
  const input = readProduct(req.body);
  if (!input) return invalidProduct(res);
  if (!isValidObjectId(req.params.id)) return sendError(res, 'NOT_FOUND', 'Product not found.', 404);

  try {
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, businessId: req.business!._id },
      {
        $set: {
          name: input.name, nameKey: productNameKey(input.name), priceMinor: input.priceMinor,
          ...(typeof input.costMinor === 'number' ? { costMinor: input.costMinor } : {}),
        },
        ...(input.costMinor === null ? { $unset: { costMinor: 1 } } : {}),
      },
      { returnDocument: 'after' }
    );
    if (!product) return sendError(res, 'NOT_FOUND', 'Product not found.', 404);
    return sendSuccess(res, toResponse(product), 'Product saved.');
  } catch (error) {
    if (isDuplicateKeyError(error)) return nameTaken(res);
    throw error;
  }
}

export async function deleteProduct(req: BusinessScopedRequest, res: Response) {
  if (!isValidObjectId(req.params.id)) return sendError(res, 'NOT_FOUND', 'Product not found.', 404);
  const { deletedCount } = await Product.deleteOne({ _id: req.params.id, businessId: req.business!._id });
  if (!deletedCount) return sendError(res, 'NOT_FOUND', 'Product not found.', 404);
  return sendSuccess(res, null, 'Product removed.');
}
