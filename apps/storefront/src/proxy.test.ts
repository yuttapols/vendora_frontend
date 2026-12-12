// @vitest-environment node
import { NextRequest } from 'next/server';
import { afterEach, expect, it, vi } from 'vitest';
import { buildCsp, proxy } from './proxy';

afterEach(() => vi.unstubAllGlobals());

it('csp_freshNoncePerRequest_noUnsafeInlineScript', async () => {
  const csp = async () =>
    (await proxy(new NextRequest('http://localhost:3000/'))).headers.get('Content-Security-Policy') ?? '';
  const [first, second] = [await csp(), await csp()];
  const script = first.split('; ').find((d) => d.startsWith('script-src')) ?? '';
  expect(script).toMatch(/'nonce-[A-Za-z0-9+/=]+'/);
  expect(script).not.toContain('unsafe');
  expect(first).not.toBe(second);
  expect(first).toContain("frame-ancestors 'none'");
});

it('firstShopVisit_handsTheGuestCookieToTheBrowser', async () => {
  const seen: Request[] = [];
  vi.stubGlobal('fetch', async (request: Request) => {
    seen.push(request);
    return Response.json(
      { status: 'C', data: {} },
      { headers: { 'Set-Cookie': 'vg=abc.def; Path=/; HttpOnly; Secure; SameSite=Lax' } },
    );
  });
  const visit = (url: string, cookie = '') =>
    proxy(new NextRequest(url, { headers: { cookie, 'x-forwarded-for': '203.0.113.7' } }));
  const first = await visit('http://localhost:3000/s/baan-somtam');
  expect(first.headers.getSetCookie()).toEqual(['vg=abc.def; Path=/; HttpOnly; Secure; SameSite=Lax']);
  expect(new URL(seen[0]?.url ?? '').pathname).toBe('/api/v1/public/shops/baan-somtam');

  // the API limits by IP: without this every visitor would share the storefront server's quota
  expect(seen[0]?.headers.get('X-Forwarded-For')).toBe('203.0.113.7');

  await visit('http://localhost:3000/s/baan-somtam', 'vg=abc.def');
  await visit('http://localhost:3000/s/..%2Fadmin');
  await visit('http://localhost:3000/signup');
  expect(seen).toHaveLength(1);
});

it('shopPage_stillOpensWhenTheGuestCookieCallFails', async () => {
  vi.stubGlobal('fetch', async () => {
    throw new TypeError('network');
  });
  const response = await proxy(new NextRequest('http://localhost:3000/s/baan-somtam'));
  expect(response.status).toBe(200);
  expect(response.headers.getSetCookie()).toEqual([]);
});

it('csp_allowsShopLogosFromCloudinaryOnly', () => {
  expect(buildCsp('n', false)).toContain("img-src 'self' data: blob: https://res.cloudinary.com;");
});
