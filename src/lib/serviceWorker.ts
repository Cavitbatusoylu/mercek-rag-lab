/**
 * Registers public/sw.js so the installed app (home screen) also opens
 * without a connection. Only production builds register it: during
 * development a caching worker would serve stale modules.
 */

/** Relative to the page, so it works from any sub-path the build is served at. */
export const SERVICE_WORKER_URL = './sw.js';

export function canRegisterServiceWorker(production: boolean, nav: Partial<Navigator> | undefined): boolean {
  return production && nav !== undefined && 'serviceWorker' in nav && nav.serviceWorker !== undefined;
}

export function registerServiceWorker(): void {
  const nav = typeof navigator === 'undefined' ? undefined : navigator;
  if (!canRegisterServiceWorker(import.meta.env.PROD, nav)) return;
  // After the page has loaded, so registration never competes with first paint.
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(SERVICE_WORKER_URL).catch(() => {
      // Offline support is an extra; the app works fully without it.
    });
  });
}
