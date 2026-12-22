import type { Business } from '@/features/business/api/businessApi';

// Remembers which business is logged in on this device, so the app can open
// and make receipts with no internet. It holds no password or token: anything
// that reaches the server still needs a valid login.
const KEY = 'ordalee.business';
const DATA_CACHE = 'ordalee-data'; // Same name as in public/sw.js

export function getLocalBusiness(): Business | null {
  try {
    const saved = localStorage.getItem(KEY);
    return saved ? (JSON.parse(saved) as Business) : null;
  } catch {
    return null;
  }
}

export function saveLocalBusiness(business: Business): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(business));
  } catch {
    // Storage is full or blocked. The app still works online.
  }
}

// Call on log in, log out, and when the server ends the session. Receipts
// that have not synced are kept: they live in their own database.
export async function forgetLocalSession(): Promise<void> {
  try {
    localStorage.removeItem(KEY);
    if ('caches' in window) await caches.delete(DATA_CACHE);
  } catch {
    // Nothing was saved.
  }
}
