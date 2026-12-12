import { NextResponse, type NextRequest } from 'next/server';
import { shopSlug } from './lib/shop-slug';
import { GUEST_COOKIE, guestCookieFor, visitorHeaders } from './lib/visitor';

/** Content-Security-Policy with a fresh nonce per request (doc 08 §8); Next adds the nonce to its scripts. */
export function buildCsp(nonce: string, isDev: boolean): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://res.cloudinary.com",
    "font-src 'self'",
    `connect-src 'self'${isDev ? ' ws:' : ''}`,
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}

export async function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const csp = buildCsp(nonce, process.env.NODE_ENV === 'development');
  const headers = new Headers(request.headers);
  headers.set('x-nonce', nonce);
  headers.set('Content-Security-Policy', csp);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set('Content-Security-Policy', csp);
  // Server Components cannot set cookies, so the guest id the API issues is handed over here.
  const slug = shopSlug(/^\/s\/([^/]+)/.exec(request.nextUrl.pathname)?.[1]);
  if (slug && !request.cookies.has(GUEST_COOKIE)) {
    for (const cookie of await guestCookieFor(slug, visitorHeaders(request.headers))) {
      response.headers.append('Set-Cookie', cookie);
    }
  }
  return response;
}

export const config = {
  matcher: [
    {
      source: '/((?!api|files|admin|_next/static|_next/image|favicon.ico).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
