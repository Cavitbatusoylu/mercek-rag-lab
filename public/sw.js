/*
 * Service worker: lets the installed app open without a connection.
 *
 * Mercek runs entirely in the browser, so once its files are cached nothing
 * else is needed. Strategy:
 *   - page (navigation) requests: network first, cached copy when offline,
 *     so a new deployment is picked up on the next online visit;
 *   - hashed build files under assets/: cache first (their names change
 *     whenever their content does);
 *   - other same-origin files (icons, fonts, manifest): stale-while-revalidate.
 * Nothing is sent anywhere; other origins are not intercepted.
 */

const VERSION = 'v1';
const SHELL_CACHE = `mercek-shell-${VERSION}`;
const ASSET_CACHE = `mercek-assets-${VERSION}`;
const MAX_ASSETS = 150;

const scopeUrl = new URL(self.registration.scope);
const shellUrl = new URL('./', scopeUrl).href;

/** Files the start page loads directly (entry script, styles, preloads). */
function linkedAssets(html) {
  const urls = new Set();
  for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const url = new URL(match[1], scopeUrl);
    if (url.origin === scopeUrl.origin && url.pathname.includes('/assets/')) urls.add(url.href);
  }
  return [...urls];
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const response = await fetch(shellUrl, { cache: 'no-cache' });
      if (!response.ok) return;
      const html = await response.clone().text();
      await (await caches.open(SHELL_CACHE)).put(shellUrl, response);
      const assets = await caches.open(ASSET_CACHE);
      await Promise.all(linkedAssets(html).map((url) => assets.add(url).catch(() => undefined)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([SHELL_CACHE, ASSET_CACHE]);
      for (const key of await caches.keys()) {
        if (key.startsWith('mercek-') && !keep.has(key)) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

/** Storing is best effort: a full or refusing cache must not cost the visitor a fresh response. */
async function store(cache, key, response) {
  try {
    await cache.put(key, response);
  } catch {
    // Quota exceeded or an uncacheable response (e.g. partial content).
  }
}

async function trim(cache) {
  const keys = await cache.keys();
  for (const request of keys.slice(0, Math.max(0, keys.length - MAX_ASSETS))) await cache.delete(request);
}

async function networkFirstPage(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) await store(cache, shellUrl, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(shellUrl);
    if (cached) return cached;
    throw error;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.status === 200) {
    await store(cache, request, response.clone());
    await trim(cache).catch(() => undefined);
  }
  return response;
}

async function staleWhileRevalidate(request, event) {
  const cache = await caches.open(SHELL_CACHE);
  const cached = await cache.match(request);
  const update = fetch(request)
    .then(async (response) => {
      if (response.status === 200) await store(cache, request, response.clone());
      return response;
    })
    .catch(() => undefined);
  if (cached) {
    event.waitUntil(update);
    return cached;
  }
  return (await update) ?? Response.error();
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== scopeUrl.origin) return;
  // The worker script itself is always fetched fresh by the browser.
  if (url.pathname.endsWith('/sw.js')) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstPage(request));
  } else if (url.pathname.includes('/assets/')) {
    event.respondWith(cacheFirst(request));
  } else {
    event.respondWith(staleWhileRevalidate(request, event));
  }
});
