// Keep in step with frontend/src/features/products/utils/productName.ts

export function cleanProductName(name: string): string {
  return name.normalize('NFC').trim().replace(/\s+/g, ' ');
}

// "Rice", " rice " and "RICE" are the same product.
export function productNameKey(name: string): string {
  return cleanProductName(name).toLowerCase();
}
