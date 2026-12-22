// Keep in step with backend/src/modules/products/productName.ts

export const MAX_PRODUCT_NAME = 100;

export function cleanProductName(name: string): string {
  return name.normalize('NFC').trim().replace(/\s+/g, ' ');
}

// "Rice", " rice " and "RICE" are the same product.
export function productNameKey(name: string): string {
  return cleanProductName(name).toLowerCase();
}

// For search: "ewa" also finds "Ẹwà".
export function searchKey(text: string): string {
  return productNameKey(text).normalize('NFD').replace(/\p{M}/gu, '');
}
