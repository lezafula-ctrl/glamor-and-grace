const CACHE_NAME = "gg-pwa-shell-v2";
const IMAGE_CACHE = "gg-pwa-images-v1";
const APP_ROOT = new URL("./", self.location).pathname;
const OFFLINE_URL = "./offline.html";
const MAX_CACHED_IMAGES = 100;

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll([
        "./offline.html",
        "./icons/gg-app-icon.svg"
      ]))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith("gg-pwa-") && key !== CACHE_NAME && key !== IMAGE_CACHE)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

async function trimImageCache(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_CACHED_IMAGES) return;
  const removeCount = keys.length - MAX_CACHED_IMAGES;
  await Promise.all(keys.slice(0, removeCount).map(key => cache.delete(key)));
}

async function imageResponse(request) {
  const cache = await caches.open(IMAGE_CACHE);
  const cached = await cache.match(request);

  // Return a previously viewed image immediately, while refreshing it in the background.
  const refresh = fetch(request).then(async response => {
    if (response && (response.ok || response.type === "opaque")) {
      await cache.put(request, response.clone());
      await trimImageCache(cache);
    }
    return response;
  }).catch(() => null);

  if (cached) {
    refresh.catch(() => {});
    return cached;
  }

  const response = await refresh;
  return response || new Response("", { status: 504, statusText: "Image unavailable offline" });
}

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET") return;

  // Cache product and other image assets, including images hosted by the store's image provider.
  if (request.destination === "image" && url.protocol === "https:") {
    event.respondWith(imageResponse(request));
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  if (url.pathname.endsWith("/icons/gg-app-icon.svg") || url.pathname.endsWith("/offline.html")) {
    event.respondWith(caches.match(request).then(cached => cached || fetch(request)));
  }
});
