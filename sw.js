const CACHE = 'campus-life-planner-v14-login-safe';

const ASSETS = [
  './manifest.json',
  './kappa-alpha-alpha-theta-logo-transparent.png',
  './campus-life-planner-icon-192.png',
  './campus-life-planner-icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Never intercept API calls or non-GET requests.
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/')
  ) {
    return;
  }

  // Never cache or serve the private app HTML from offline storage.
  // The server must check the login cookie for every app navigation.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request, { cache: 'no-store' }).catch(() =>
        new Response(
          '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title><body style="font-family:system-ui;padding:32px;max-width:520px;margin:auto"><h1>You are offline</h1><p>Connect to the internet to sign in and open Campus Life Planner.</p></body></html>',
          {
            status: 503,
            headers: {
              'Content-Type': 'text/html; charset=utf-8',
              'Cache-Control': 'no-store, private',
              'X-Content-Type-Options': 'nosniff'
            }
          }
        )
      )
    );
    return;
  }

  // Cache only explicitly listed public static assets, never app data or HTML.
  const isAsset = ASSETS.some((asset) =>
    url.pathname === new URL(asset, self.location.origin).pathname
  );

  if (!isAsset) return;

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;

      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })
  );
});
