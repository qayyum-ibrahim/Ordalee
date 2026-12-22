'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

export function ServiceWorkerRegister() {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    // A slow answer arrived after a saved copy was shown. Only screens still
    // showing a saved copy need to load it.
    function handleMessage(event: MessageEvent) {
      if (event.data?.type === 'DATA_CHANGED') void queryClient.invalidateQueries({ predicate: isShowingSavedCopy });
    }
    navigator.serviceWorker.addEventListener('message', handleMessage);

    navigator.serviceWorker.register('/sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then((registration) => registration.active?.postMessage({ type: 'PREPARE_OFFLINE' }))
      .catch((err) => console.error('Service worker registration failed:', err));

    return () => navigator.serviceWorker.removeEventListener('message', handleMessage);
  }, [queryClient]);

  return null;
}

function isShowingSavedCopy(query: { state: { data: unknown } }): boolean {
  return !!(query.state.data as { savedAt?: string } | undefined)?.savedAt;
}
