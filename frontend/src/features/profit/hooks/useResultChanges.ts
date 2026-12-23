'use client';

import { useEffect, useState } from 'react';
import { offlineDb, ResultChange } from '@/lib/offline/db';
import { RESULT_CHANGED } from '../offline/resultSync';

export function useResultChanges(businessId: string | undefined): ResultChange[] {
  const [changes, setChanges] = useState<ResultChange[]>([]);

  useEffect(() => {
    if (!businessId) return;
    async function load() {
      setChanges(await offlineDb.resultChanges.where('businessId').equals(businessId!).toArray());
    }
    void load();
    window.addEventListener(RESULT_CHANGED, load);
    return () => window.removeEventListener(RESULT_CHANGED, load);
  }, [businessId]);

  return changes;
}
