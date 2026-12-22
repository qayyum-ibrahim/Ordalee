import { useSyncExternalStore } from 'react';

// Chrome, Edge and Samsung Internet hand the page this event when the app can
// be installed. Keeping it lets our own button open the install window.
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

declare global {
  interface Window {
    __installPrompt?: InstallPromptEvent;
  }
}

export type InstallMode =
  | 'prompt' // One tap opens the install window
  | 'ios' // Apple only allows installing by hand, from the Share menu
  | 'android' // The browser has not offered installing: use its menu
  | 'in-app'; // Inside WhatsApp, Instagram or similar, which cannot install

const INSTALLED_KEY = 'ordalee.installed';
const IN_APP_BROWSER = /FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)/;

function wasInstalled(): boolean {
  try {
    return localStorage.getItem(INSTALLED_KEY) === 'yes';
  } catch {
    return false;
  }
}

function rememberInstalled(): void {
  try {
    localStorage.setItem(INSTALLED_KEY, 'yes');
  } catch {
    // Storage is blocked. The button simply shows again.
  }
}

// null means there is nothing to offer: already installed, or not possible.
export function getInstallMode(): InstallMode | null {
  const isOpenAsApp = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  if (isOpenAsApp) return null;
  // Browsers only send this when the app is not installed.
  if (window.__installPrompt) return 'prompt';

  const ua = navigator.userAgent;
  // iPads say they are Macs, but Macs have no touch screen.
  const isIos = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (isIos) return IN_APP_BROWSER.test(ua) || !/Safari\//.test(ua) ? 'in-app' : 'ios';
  if (/Android/.test(ua) && !wasInstalled()) return IN_APP_BROWSER.test(ua) ? 'in-app' : 'android';
  return null;
}

function subscribe(onChange: () => void) {
  function handleInstalled() {
    window.__installPrompt = undefined;
    rememberInstalled();
    onChange();
  }
  window.addEventListener('install-changed', onChange);
  window.addEventListener('appinstalled', handleInstalled);
  return () => {
    window.removeEventListener('install-changed', onChange);
    window.removeEventListener('appinstalled', handleInstalled);
  };
}

export function useInstallMode(): InstallMode | null {
  return useSyncExternalStore(subscribe, getInstallMode, () => null);
}

// Opens the browser's install window. The event only works one time.
export async function openInstallPrompt(): Promise<void> {
  const event = window.__installPrompt;
  if (!event) return;
  await event.prompt();
  const { outcome } = await event.userChoice;
  window.__installPrompt = undefined;
  if (outcome === 'accepted') rememberInstalled();
  window.dispatchEvent(new Event('install-changed'));
}
