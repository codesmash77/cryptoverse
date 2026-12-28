import type { NextConfig } from "next";
import generated from "./generated-csp.json";
import { PWA_BUILD } from "./lib/pwa-release";

const OFFLINE_POLICY = "default-src 'none'; style-src 'sha256-ZJ102+EomQTfGFQWKJUUHXGcY0nB3ZaCo+i/ZkIxPRM='; font-src data:; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'";
const RETIRE_WORKER_POLICY = "default-src 'none'; script-src 'self'; connect-src 'none'";
const config: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  generateBuildId: async () => PWA_BUILD,
  async rewrites() { return [{ source: "/offline", destination: "/offline.html" }]; },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }, ...(generated.ready && process.env.NODE_ENV==='production' ? [
      // Apply the exact trusted static 404 hash policy to other document
      // routes, excluding request-time routes and non-document assets.
      {source:"/((?!account/?$|crypto/[^/]+/?$|api/market/?$|api/auth(?:/|$)|_next(?:/|$)|fonts(?:/|$)|icons(?:/|$)|offline(?:\\.html)?/?$|sw\\.js/?$|service-worker\\.js/?$|mark.svg|manifest.webmanifest|offline-recovery\\.txt/?$|robots.txt|favicon.ico).*)",headers:[{key:"Content-Security-Policy",value:generated.notFoundPolicy}]},
      ...Object.entries(generated.policies as Record<string,string>).map(([source,value])=>({source,headers:[{key:"Content-Security-Policy",value}]})),
    ] : []), ...["/offline.html", "/offline"].map(source=>({source,headers:[
      {key:"Content-Security-Policy",value:OFFLINE_POLICY},
      {key:"X-Content-Type-Options",value:"nosniff"},
      {key:"X-Frame-Options",value:"DENY"},
      {key:"Referrer-Policy",value:"no-referrer"},
    ]})), {
      source: "/offline-recovery.txt",
      headers: [
        {key:"Content-Type",value:"text/plain; charset=utf-8"},
        {key:"Cache-Control",value:"no-cache, no-store, must-revalidate"},
        {key:"Content-Security-Policy",value:"default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"},
      ],
    }, {
      source: "/service-worker.js",
      headers: [
        {key:"Cache-Control",value:"no-cache, no-store, must-revalidate"},
        {key:"Content-Type",value:"application/javascript; charset=utf-8"},
        {key:"X-Content-Type-Options",value:"nosniff"},
        {key:"Content-Security-Policy",value:RETIRE_WORKER_POLICY},
      ],
    }, {
      source: "/api/market",
      headers: [{key:"Content-Security-Policy",value:"default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'"}],
    }, {
      source: "/api/auth/:path*",
      headers: [{key:"Content-Security-Policy",value:"frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; connect-src 'self'"}],
    }, {
      source: "/icons/identity/:path*",
      headers: [{ key: "Cache-Control", value: "public,max-age=31536000,immutable" }],
    }, {
      source: "/manifest.webmanifest",
      headers: [{ key: "Cache-Control", value: "no-cache, must-revalidate" }],
    }, {
      source: "/release.json",
      headers: [
        { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        { key: "Content-Type", value: "application/json; charset=utf-8" },
        { key: "X-Content-Type-Options", value: "nosniff" },
      ],
    }, {
      source: "/sw.js",
      headers: [
        { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Content-Security-Policy", value: "default-src 'none'; script-src 'self'; connect-src 'self'" },
      ],
    }];
  },
};
export default config;
