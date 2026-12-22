// Runs in the page head: the event can arrive before React has started.
export const CAPTURE_INSTALL_PROMPT = `addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__installPrompt=e;dispatchEvent(new Event('install-changed'))})`;
