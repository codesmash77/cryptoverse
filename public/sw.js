// Deliberately cache one public, self-contained HTML document and nothing else.
const CACHE_PREFIX = "cryptoverse-offline-";
const VERSION = "116d5451efdf2f6f";
const PREVIOUS = "62ad4651bbce7c0b", UPDATE_SCHEMA=1;
const CACHE = CACHE_PREFIX + VERSION;
const FALLBACK = "/offline.html";
const publicRoutes = new Set(["/", "/cryptocurrencies", "/pricetracker", "/cryptoanalyzer", "/returnscalc", "/news"]);

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const safeRequest = new Request(FALLBACK, { cache: "reload", credentials: "omit", redirect: "error" });
    await (await caches.open(CACHE)).add(safeRequest);
    // Do not force activation at install. Other windows may still be open.
  })());
});

// Report exact build only. Never force activation: another window can open
// between a client count and skipWaiting, so the browser owns activation.
self.addEventListener("message", event => {
  if(event.data?.type === "CV_UPDATE_VERSION")event.ports[0]?.postMessage({version:VERSION});
  if(event.data?.type === "CV_UPDATE_COMPAT")event.ports[0]?.postMessage({version:VERSION,previous:PREVIOUS,schema:UPDATE_SCHEMA});
  if(event.data?.type === "CV_UPDATE_WINDOWS"&&event.ports[0])event.waitUntil((async()=>{try{const source=event.source,url=new URL(source?.url||''),route=url.pathname.replace(/\/$/,"")||"/",windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});const own=source?.type==='window'&&source.visibilityState==='visible'&&url.origin===self.location.origin&&(publicRoutes.has(route)||/^\/crypto\/[a-z\d][a-z\d-]{0,74}$/.test(route))&&windows.length===1&&windows[0].id===source.id&&windows[0].visibilityState==='visible';event.ports[0].postMessage({version:VERSION,schema:UPDATE_SCHEMA,own});}catch{event.ports[0].postMessage({own:false})}})());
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
