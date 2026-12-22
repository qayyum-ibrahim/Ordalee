'use client';

import { useEffect, useState } from 'react';
import { getLocalBusiness } from '@/lib/offline/localSession';
import { refreshAccessToken } from '@/lib/services/apiClient';
import { useAuthStore } from '../store/authStore';

type SessionStatus = 'checking' | 'authenticated' | 'unauthenticated';

export function useSessionCheck(): SessionStatus {
  const accessToken = useAuthStore((state) => state.accessToken);
  const [result, setResult] = useState<SessionStatus>('checking');

  useEffect(() => {
    if (accessToken) return;
    let cancelled = false;

    async function check() {
      // Someone is logged in on this device: open the app straight away and
      // confirm with the server behind it. With no internet that check
      // simply doesn't finish, and the app stays open.
      if (getLocalBusiness()) setResult('authenticated');
      try {
        // No in-memory token (e.g. a fresh page load), but the httpOnly
        // refresh cookie may still hold a valid session.
        await refreshAccessToken();
      } catch {
        // A refused session has cleared the local business by now.
        if (!cancelled && !getLocalBusiness()) setResult('unauthenticated');
      }
    }

    void check();
    return () => { cancelled = true; };
  }, [accessToken]);

  return accessToken ? 'authenticated' : result;
}
