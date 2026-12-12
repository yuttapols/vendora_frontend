// @vitest-environment node
import { NextRequest } from 'next/server';
import { expect, it } from 'vitest';
import { proxy } from './proxy';

it('csp_freshNoncePerRequest_noUnsafeInlineScript', () => {
  const csp = () =>
    proxy(new NextRequest('http://localhost:3000/')).headers.get('Content-Security-Policy') ?? '';
  const [first, second] = [csp(), csp()];
  const script = first.split('; ').find((d) => d.startsWith('script-src')) ?? '';
  expect(script).toMatch(/'nonce-[A-Za-z0-9+/=]+'/);
  expect(script).not.toContain('unsafe');
  expect(first).not.toBe(second);
  expect(first).toContain("frame-ancestors 'none'");
});
