// Three separate stores:
//  - shells: the app's pages. They hold no business data, so any visitor
//    can share them.
//  - static: scripts, styles, fonts and images.
//  - data: the last API answers. The app deletes this store on log in and
//    log out (see src/lib/offline/localSession.ts), so one account never
//    sees another account's data.
const SHELLS = 'ordalee-shells-v3';
const STATIC = 'ordalee-static-v3';
const DATA = 'ordalee-data';

const SHELL_PATHS = ['/dashboard', '/receipts', '/receipts/new', '/receipts/view', '/customers', '/customers/view', '/expenses', '/products', '/settings', '/login'];
const STATIC_FILE = /\.(?:png|jpg|jpeg|svg|webp|ico|ttf|woff2)$/;

// On a very weak network a request can hang for minutes. When a saved copy
// exists, stop waiting after this long and use it.
const PATIENCE_MS = 4000;

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => ![SHELLS, STATIC, DATA].includes(key)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

// The app sends this each time it starts.
self.addEventListener('message', (event) => {
  if (event.data?.type === 'PREPARE_OFFLINE') event.waitUntil(prepareShells().catch(() => {}));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  // Only GET is safe to cache — a cached POST/PATCH response would mean
  // a receipt creation or a business update silently replaying stale
  // data instead of actually hitting the server.
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const isOurs = url.origin === self.location.origin;

  if (url.pathname.includes('/api/v1/')) {
    // Never answer a session refresh from a saved copy.
    if (!url.pathname.includes('/auth/')) event.respondWith(answerData(event));
  } else if (request.mode === 'navigate') {
    if (isOurs) event.respondWith(answerPage(event, url.pathname));
  } else if ((isOurs && url.pathname.startsWith('/_next/static/')) || STATIC_FILE.test(url.pathname)) {
    event.respondWith(answerStatic(event));
  }
  // Anything else, such as Next.js page data, goes to the network. If that
  // fails, Next.js loads the full page, which answerPage can serve.
});

// Rejects after PATIENCE_MS, but only when there is something to fall back to.
function withPatience(response, hasFallback) {
  if (!hasFallback) return response;
  return Promise.race([
    response,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Too slow')), PATIENCE_MS)),
  ]);
}

async function answerPage(event, path) {
  const shells = await caches.open(SHELLS);
  const saved = await shells.match(path);
  try {
    const response = await withPatience(fetch(event.request), saved);
    if (response.status < 500 || !saved) return response;
  } catch {
    // Offline or too slow.
  }
  if (saved) return saved;
  const home = await shells.match('/dashboard');
  return home ? Response.redirect('/dashboard') : Response.error();
}

async function answerData(event) {
  const data = await caches.open(DATA);
  const saved = await data.match(event.request);
  const live = fetch(event.request);
  // Runs even when we stop waiting, so a slow answer is still kept.
  event.waitUntil(live.then((response) => keepData(data, event.request, response.clone(), saved?.clone())).catch(() => {}));

  try {
    const response = await withPatience(live, saved);
    if (response.status < 500 || !saved) return response;
  } catch {
    // Offline or too slow.
  }
  return saved || Response.error();
}

async function keepData(data, request, response, previous) {
  if (!response.ok) return;
  const body = await response.text();
  // Marks the copy with the time, so a screen can say how old it is.
  const headers = new Headers(response.headers);
  headers.set('x-saved-at', new Date().toISOString());
  await data.put(request, new Response(body, { status: response.status, headers }));

  // A screen may be showing the previous copy. Tell it only when something
  // changed, or a slow network would make it reload again and again.
  if (previous && (await previous.text()) !== body) {
    for (const client of await self.clients.matchAll()) client.postMessage({ type: 'DATA_CHANGED', url: request.url });
  }
}

async function answerStatic(event) {
  // Cache-first: Next.js puts a content hash in these names, so a saved
  // copy is never out of date.
  const saved = await caches.match(event.request);
  if (saved) return saved;
  const response = await fetch(event.request);
  if (response.ok || response.type === 'opaque') {
    const clone = response.clone();
    event.waitUntil(caches.open(STATIC).then((cache) => cache.put(event.request, clone)));
  }
  return response;
}

// Saves every page and the files it needs, so the app opens with no internet
// even on a page this device has never visited.
async function prepareShells() {
  const shells = await caches.open(SHELLS);
  const saved = await Promise.all(SHELL_PATHS.map((path) => shells.match(path)));

  // One small request is enough to tell whether a new version is out.
  const probePath = '/receipts/new';
  const probe = await fetchPage(probePath);
  const savedProbe = saved[SHELL_PATHS.indexOf(probePath)];
  const isCurrent = savedProbe && (await savedProbe.text()) === (await probe.clone().text());

  // The probe page is saved last: if this is interrupted, the next start
  // sees the difference and finishes the job.
  for (const [i, path] of SHELL_PATHS.entries()) {
    if (path !== probePath && !(isCurrent && saved[i])) await saveShell(shells, path, await fetchPage(path));
  }
  if (!isCurrent) await saveShell(shells, probePath, probe);
}

async function fetchPage(path) {
  const response = await fetch(path, { cache: 'no-cache' });
  if (!response.ok || response.redirected) throw new Error(`Could not save ${path}`);
  return response;
}

// Files first, page last, so a saved page always has everything it needs.
async function saveShell(shells, path, response) {
  const html = await response.clone().text();
  const files = new Set(html.match(/\/_next\/static\/[\w.~/-]+\.(?:js|css|woff2)/g) || []);
  const cache = await caches.open(STATIC);

  await Promise.all([...files].map(async (file) => {
    const asset = await saveFile(cache, file);
    if (!file.endsWith('.css')) return;
    // Only the Latin fonts: the others are for alphabets the app doesn't use.
    const fonts = (await asset.text()).match(/[^("']+inter-latin(?:-ext)?-wght[^)"']+\.woff2/g) || [];
    await Promise.all(fonts.map((font) => saveFile(cache, new URL(font, new URL(file, self.location.origin)).pathname)));
  }));

  await shells.put(path, response);
}

async function saveFile(cache, path) {
  const saved = await cache.match(path);
  if (saved) return saved;
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Could not save ${path}`);
  await cache.put(path, response.clone());
  return response;
}
