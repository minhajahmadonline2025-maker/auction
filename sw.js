/**
 * sw.js — Pro Auction service worker
 * Caches the static app shell (HTML/manifest/icons) for offline load and
 * fast repeat visits. Firebase/Firestore/Auth traffic is NEVER intercepted
 * here — those stay fully live so bidding data is always fresh; Firestore's
 * own SDK-level offline persistence (configured in each page) handles that
 * layer separately.
 */

const CACHE_VERSION = 'v1';
const CACHE_NAME = `pro-auction-shell-${CACHE_VERSION}`;

// The static app shell — everything needed to render a usable screen offline.
const SHELL_ASSETS = [
  './',
  './admin.html',
  './super-admin.html',
  './leader.html',
  './live.html',
  './manifest.json',
  './pwa-install.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

// Hosts this service worker will NEVER cache or intercept — real-time data
// and auth must always go straight to the network.
const NEVER_CACHE_HOSTS = [
  'firestore.googleapis.com',
  'identitytoolkit.googleapis.com',
  'securetoken.googleapis.com',
  'firebase.googleapis.com',
  'firebaseinstallations.googleapis.com',
  'www.googleapis.com'
];

/* ---------------- INSTALL: pre-cache the shell ---------------- */
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

/* ---------------- ACTIVATE: drop old cache versions ---------------- */
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith('pro-auction-shell-') && key !== CACHE_NAME)
            .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

/* ---------------- FETCH: offline cache strategy ----------------
 * - Firebase/Firestore/Auth requests: pass straight through, untouched.
 * - Navigations (HTML pages): network-first, falling back to the cached
 *   shell page so a reload works offline; cache is refreshed on success.
 * - Everything else same-origin (CSS/JS/icons/manifest): stale-while-
 *   revalidate — serve instantly from cache, then update the cache in
 *   the background for next time.
 * - Cross-origin CDN assets (fonts, PapaParse, html2canvas, etc.):
 *   cache-first with a network fallback, since versioned CDN URLs rarely
 *   change content.
 */
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  if (event.request.method !== 'GET') return; // never cache writes
  if (NEVER_CACHE_HOSTS.some(h => url.hostname.includes(h))) return; // let Firebase traffic through untouched

  if (event.request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(event.request));
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(staleWhileRevalidate(event.request));
  } else {
    event.respondWith(cacheFirst(event.request));
  }
});

async function networkFirstNavigation(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const fresh = await fetch(request);
    cache.put(request, fresh.clone());
    return fresh;
  } catch (err) {
    const cached = await cache.match(request);
    return cached || cache.match('./admin.html');
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const networkFetch = fetch(request)
    .then(fresh => { cache.put(request, fresh.clone()); return fresh; })
    .catch(() => cached);
  return cached || networkFetch;
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const fresh = await fetch(request);
    if (fresh.ok) cache.put(request, fresh.clone());
    return fresh;
  } catch (err) {
    return cached; // undefined if never cached — request simply fails offline
  }
}

/* ---------------- Manual cache refresh trigger from pwa-install.js ---------------- */
self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
