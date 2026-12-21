// Deliberately cache one public, self-contained HTML document and nothing else.
const CACHE_PREFIX = "cryptoverse-offline-";
const CACHE = CACHE_PREFIX + "v1";
const FALLBACK = "/offline.html";
const publicRoutes = new Set(["/", "/cryptocurrencies", "/pricetracker", "/cryptoanalyzer", "/returnscalc", "/news"]);

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const safeRequest = new Request(FALLBACK, { cache: "reload", credentials: "omit", redirect: "error" });
    await (await caches.open(CACHE)).add(safeRequest);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || req.mode !== "navigate" || url.origin !== self.location.origin ||
      url.searchParams.has("_rsc") || req.headers.has("RSC") || req.headers.has("Next-Router-Prefetch") ||
      !(publicRoutes.has(url.pathname.replace(/\/$/, "") || "/") || /^\/crypto\/[a-z\d][a-z\d-]{0,79}\/?$/.test(url.pathname))) return;
  event.respondWith((async () => {
    try {
      return await fetch(req, { cache: "no-store" });
    } catch {
      return (await (await caches.open(CACHE)).match(FALLBACK)) ?? Response.error();
    }
  })());
});
