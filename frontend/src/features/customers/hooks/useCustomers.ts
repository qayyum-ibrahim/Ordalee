'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CreditChange, offlineDb } from '@/lib/offline/db';
import { listCustomersRequest } from '../api/customersApi';
import { CREDIT_CHANGED } from '../offline/creditSync';
import { buildCustomers } from '../utils/customers';

export function useCustomers(businessId: string | undefined) {
  const [changes, setChanges] = useState<CreditChange[]>([]);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['customers', businessId],
    queryFn: () => listCustomersRequest(businessId!),
    enabled: !!businessId,
  });

  useEffect(() => {
    if (!businessId) return;
    async function load() {
      setChanges(await offlineDb.creditChanges.where('businessId').equals(businessId!).toArray());
    }
    void load();
    window.addEventListener(CREDIT_CHANGED, load);
    return () => window.removeEventListener(CREDIT_CHANGED, load);
  }, [businessId]);

  const customers = useMemo(() => buildCustomers(data, changes), [data, changes]);
  return { customers, changes, isLoading, isError: isError && !data, refetch };
}
