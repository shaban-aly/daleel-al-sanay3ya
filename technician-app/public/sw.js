const CACHE_NAME = "daleel-tech-static-v1";

const PRECACHE_URLS = [
  "/offline",
  "/web-app-manifest-192x192.png",
  "/web-app-manifest-512x512.png",
  "/favicon-96x96.png",
  "/apple-touch-icon.png",
  "/favicon.ico",
];

const STATIC_ICON_PATHS = new Set([
  "/web-app-manifest-192x192.png",
  "/web-app-manifest-512x512.png",
  "/favicon-96x96.png",
  "/apple-touch-icon.png",
  "/favicon.ico",
]);

const BYPASS_PREFIXES = [
  "/api/",
  "/auth/",
  "/login",
  "/dashboard",
  "/onboarding",
  "/forgot-password",
  "/reset-password",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) {
    return;
  }

  if (
    request.headers.get("RSC") !== null ||
    url.searchParams.has("_rsc")
  ) {
    return;
  }

  if (
    url.pathname.startsWith("/_next/static/") ||
    STATIC_ICON_PATHS.has(url.pathname)
  ) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }
        return fetch(request).then((networkResponse) => {
          if (
            networkResponse &&
            networkResponse.ok &&
            networkResponse.type === "basic"
          ) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseClone);
            });
          }
          return networkResponse;
        });
      })
    );
    return;
  }

  if (BYPASS_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) {
    if (request.mode === "navigate") {
      event.respondWith(
        fetch(request).catch(async () => {
          const offlinePage = await caches.match("/offline");
          return offlinePage || Response.error();
        })
      );
    }
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const offlinePage = await caches.match("/offline");
        return offlinePage || Response.error();
      })
    );
  }
});
