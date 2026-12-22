'use client';

import { useSyncExternalStore } from 'react';
import { WifiOff } from 'lucide-react';

function subscribe(onChange: () => void) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

export function OfflineBar() {
  const isOnline = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  return (
    <div role="status" className="sticky top-0 z-30">
      {!isOnline && (
        <p className="flex items-center gap-2.5 bg-warning-soft px-5 py-3 text-sm font-medium text-warning">
          <WifiOff className="h-4.5 w-4.5 shrink-0" />No internet. Receipts are saved on this device.
        </p>
      )}
    </div>
  );
}
