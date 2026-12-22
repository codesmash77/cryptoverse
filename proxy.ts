import { NextRequest, NextResponse } from 'next/server';
import generated from './generated-csp.json';

// Nonces are unique per document request, supplied to Next's rendering pipeline
// through the request-side CSP. No global static header can intersect this policy.
export function proxy(request: NextRequest) {
  // Local HMR has no generated static artifact to authenticate. Production
  // remains fail-closed for any ungenerated request-time document.
  if(process.env.NODE_ENV!=='production')return NextResponse.next();
  if(!generated.ready||!generated.themeHash)return new NextResponse("Document policy not built.",{status:503,headers:{"Content-Security-Policy":"default-src 'none'"}});
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18))));
  const policy = [
    "default-src 'self'", `script-src 'self' 'nonce-${nonce}' '${generated.themeHash}' 'strict-dynamic'`,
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
// Only routes with genuinely request-time content use the nonce proxy. Static
// document policies are exact build-time hashes in Next configuration.
export const config={matcher:['/account/:path*','/crypto/:path*']};
