// Deliberately cache one public, self-contained HTML document and nothing else.
const CACHE_PREFIX = "cryptoverse-offline-";
const VERSION = "400469d6ba289396";
const PREVIOUS = "ee0dede35546799d", UPDATE_SCHEMA=1;
const CACHE = CACHE_PREFIX + VERSION;
const FALLBACK = "/offline.html";
// Non-HTML transport avoids provider/browser-only HTML transformations. The
// build pins the exact offline document bytes; cache only the verified notice.
const RECOVERY_PAYLOAD = "/offline-recovery.txt";
const OFFLINE_SHA256 = "d289144c3a3f2c8fada6a0342e7a1e17ad3635d7c2b0d5407360357a40799d97";
const RECOVERY_LIMIT = 131072;
const RECOVERY_HEADERS = {
  "Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store",
  "Content-Security-Policy":"default-src 'none'; style-src 'sha256-ZJ102+EomQTfGFQWKJUUHXGcY0nB3ZaCo+i/ZkIxPRM='; font-src data:; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'",
  "X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY","Referrer-Policy":"no-referrer"
};
async function verifiedRecovery(response) {
  if (!response || !response.ok || !response.body) throw Error("Offline notice unavailable");
  const reader=response.body.getReader(),chunks=[];let length=0;
  try {
    while (true) {
      const {done,value}=await reader.read(); if(done)break;
      length+=value.byteLength; if(length>RECOVERY_LIMIT){await reader.cancel();throw Error("Offline notice exceeds size limit");}
      chunks.push(value);
    }
  } finally {reader.releaseLock();}
  const bytes=new Uint8Array(length);let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  const actual=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");
  if(actual!==OFFLINE_SHA256)throw Error("Offline notice failed exact integrity verification");
  return bytes;
}
const publicRoutes = new Set(["/", "/cryptocurrencies", "/pricetracker", "/cryptoanalyzer", "/returnscalc", "/news"]);

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const safeRequest = new Request(RECOVERY_PAYLOAD, { cache: "reload", credentials: "omit", redirect: "error" });
    try {
      const response=await fetch(safeRequest);
      if(!/^text\/plain(?:;|$)/i.test(response.headers.get("Content-Type")||""))throw Error("Unexpected offline transport MIME");
      const bytes=await verifiedRecovery(response);
      await (await caches.open(CACHE)).put(FALLBACK,new Response(bytes,{status:200,headers:RECOVERY_HEADERS}));
    } catch(error) {await caches.delete(CACHE);throw error;}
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
    // Never retire an older notice until this cohort's exact notice is intact.
    await verifiedRecovery(await (await caches.open(CACHE)).match(FALLBACK));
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
      const cached=await (await caches.open(CACHE)).match(FALLBACK);
      // Verify again on use; an altered cache is never rendered as trusted HTML.
      try {return new Response(await verifiedRecovery(cached),{status:503,headers:RECOVERY_HEADERS});}
      catch {return Response.error();}
    }
  })());
});
