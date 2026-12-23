'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { offlineDb, PendingProduct } from '@/lib/offline/db';
import { listProductsRequest } from '../api/productsApi';
import { PRODUCTS_CHANGED } from '../offline/productSync';
import { productNameKey } from '../utils/productName';

export interface ProductOption {
  key: string;
  id?: string; // Missing until it has synced
  name: string;
  priceMinor: number;
  costMinor?: number; // Missing = not known
}

// The server's products, most sold first, then the ones still waiting on
// this device.
export function useProducts(businessId: string | undefined) {
  const [pending, setPending] = useState<PendingProduct[]>([]);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['products', businessId],
    queryFn: () => listProductsRequest(businessId!),
    enabled: !!businessId,
  });

  useEffect(() => {
    if (!businessId) return;
    async function load() {
      setPending(await offlineDb.pendingProducts.where('businessId').equals(businessId!).toArray());
    }
    void load();
    window.addEventListener(PRODUCTS_CHANGED, load);
    return () => window.removeEventListener(PRODUCTS_CHANGED, load);
  }, [businessId]);

  const products = useMemo(() => {
    const byKey = new Map<string, ProductOption>();
    for (const { _id, name, priceMinor, costMinor } of data?.products ?? []) {
      const key = productNameKey(name);
      byKey.set(key, { key, id: _id, name, priceMinor, costMinor: costMinor ?? undefined });
    }
    for (const { name, priceMinor, costMinor } of pending) {
      const key = productNameKey(name);
      if (!byKey.has(key)) byKey.set(key, { key, name, priceMinor, costMinor });
    }
    return [...byKey.values()];
  }, [data, pending]);

  return { products, isLoading, isError: isError && !data, refetch };
}
