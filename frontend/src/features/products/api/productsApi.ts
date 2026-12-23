import { apiClient } from '@/lib/services/apiClient';

export interface ProductInput {
  name: string;
  priceMinor: number;
  costMinor?: number | null; // What one costs the seller. null = not known
}

export interface Product extends ProductInput {
  _id: string;
  clientProductId: string;
  timesSold: number;
}

export interface ProductList {
  products: Product[];
  // Set when this is a copy saved on the device, not a live answer.
  savedAt?: string;
}

export async function listProductsRequest(businessId: string): Promise<ProductList> {
  const { data, headers } = await apiClient.get<{ data: { products: Product[] } }>(`/businesses/${businessId}/products`);
  return { products: data.data.products, savedAt: headers['x-saved-at'] };
}

export async function createProductRequest(businessId: string, input: ProductInput & { clientProductId: string }): Promise<void> {
  await apiClient.post(`/businesses/${businessId}/products`, input);
}

export async function updateProductRequest(businessId: string, productId: string, input: ProductInput): Promise<void> {
  await apiClient.patch(`/businesses/${businessId}/products/${productId}`, input);
}

export async function deleteProductRequest(businessId: string, productId: string): Promise<void> {
  await apiClient.delete(`/businesses/${businessId}/products/${productId}`);
}
