/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core';
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
  type PrecacheEntry,
} from 'workbox-precaching';
import { ExpirationPlugin } from 'workbox-expiration';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { CacheFirst } from 'workbox-strategies';

declare const self: ServiceWorkerGlobalScope & {
  /** Filled in at build time by vite-plugin-pwa with the app shell's files. */
  __WB_MANIFEST: (PrecacheEntry | string)[];
};

/** The app lives below this path (GitHub Pages project site). Same as `base` in vite.config.ts. */
const BASE = '/inkless-studio/';
const SHARE_TARGET = `${BASE}share-target`;
/** Images received through the Web Share Target wait here until the page picks them up. */
const SHARE_CACHE = 'inkless-share';
/** Font files that are not precached are kept here after their first use. */
const FONT_CACHE = 'inkless-fonts';
/** Room for every font the catalogue offers (about 70 fonts, one or two files each). */
const MAX_CACHED_FONT_FILES = 200;

/**
 * Service worker: precaches the app shell so the app opens offline, caches font files the first time
 * they are used, and receives shared images. Nothing else is intercepted.
 */

// A new version waits until the page asks it to take over (`src/lib/appUpdate.ts`).
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    void self.skipWaiting();
  }
});
clientsClaim();
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

/**
 * Web Share Target: the OS posts the shared image(s) as multipart form data (`manifest.share_target`).
 * Each file is stored in Cache Storage under `${BASE}__shared__/<timestamp>-<i>`, then the browser is
 * redirected (303, so it follows with GET) to the app's `#/share` route with the keys. Files are
 * taken from every form field, not only `image`, since the sending app decides how a file is
 * labelled; a share without any file goes to `#/share?empty=1`.
 */
async function receiveSharedImages(request: Request): Promise<Response> {
  const form = await request.formData();
  const cache = await caches.open(SHARE_CACHE);
  const stamp = Date.now();
  const keys: string[] = [];
  let index = 0;
  for (const [, value] of form.entries()) {
    if (typeof value === 'string' || value.size === 0) {
      continue;
    }
    const key = `${BASE}__shared__/${String(stamp)}-${String(index)}`;
    await cache.put(
      key,
      new Response(value, {
        headers: { 'Content-Type': value.type || 'application/octet-stream' },
      }),
    );
    keys.push(key);
    index += 1;
  }
  if (keys.length === 0) {
    return Response.redirect(`${BASE}#/share?empty=1`, 303);
  }
  const ids = keys.map(encodeURIComponent).join(',');
  return Response.redirect(`${BASE}#/share?ids=${ids}`, 303);
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method === 'POST' && url.pathname === SHARE_TARGET) {
    event.respondWith(receiveSharedImages(event.request));
  }
});

// Fonts that are not precached (see `vite.config.ts`) are fetched once, then served from the cache,
// so a font that was used once also works offline. Precached fonts match the precache route first.
registerRoute(
  ({ url }) => url.origin === self.location.origin && url.pathname.endsWith('.woff2'),
  new CacheFirst({
    cacheName: FONT_CACHE,
    plugins: [new ExpirationPlugin({ maxEntries: MAX_CACHED_FONT_FILES })],
  }),
);

// Every other page is the app.
registerRoute(new NavigationRoute(createHandlerBoundToURL(`${BASE}index.html`)));
