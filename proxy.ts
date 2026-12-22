import { NextRequest, NextResponse } from 'next/server';

// Nonces are unique per document request, supplied to Next's rendering pipeline
// through the request-side CSP. No global static header can intersect this policy.
export function proxy(request: NextRequest) {
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18))));
  const production = process.env.NODE_ENV === 'production';
  const policy = [
    "default-src 'self'", `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${production?'':" 'unsafe-eval'"}`,
    `style-src 'self' 'nonce-${nonce}'`, "style-src-attr 'none'", "script-src-attr 'none'",
    "img-src 'self' data:", "font-src 'self' data:", "media-src 'self'", "connect-src 'self'",
    "worker-src 'self'", "manifest-src 'self'", "object-src 'none'", "frame-src 'none'", "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'"
  ].join('; ');
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-cv-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', policy);
  // Keep data providers cached at their original API boundaries, never reuse
  // a nonce-bearing server-rendered document across visitors.
  const response = NextResponse.next({request:{headers:requestHeaders}});
  response.headers.set('Content-Security-Policy',policy);
  response.headers.set('Cache-Control','private, no-store, max-age=0');
  response.headers.set('Netlify-CDN-Cache-Control','no-store');
  response.headers.set('CDN-Cache-Control','no-store');
  return response;
}
// Cover prefetched document requests too: the same URL can return HTML, and
// a caller-controlled prefetch header must not create an unprotected response.
export const config={matcher:['/((?!api/|_next/|fonts/|icons/|favicon.ico|manifest.webmanifest|sw.js|service-worker.js|mark.svg|offline.html|robots.txt).*)']};
