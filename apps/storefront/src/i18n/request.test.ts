import { expect, it, vi } from 'vitest';
import request from './request';

// Only the config function itself is needed here.
vi.mock('next-intl/server', () => ({ getRequestConfig: (fn: unknown) => fn }));
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => undefined }),
  headers: async () => new Headers({ 'accept-language': 'en-US,en;q=0.9' }),
}));

it('firstVisit_isThai_alsoInAnEnglishBrowser', async () => {
  const config = await request({ requestLocale: Promise.resolve(undefined) });
  expect(config.locale).toBe('th');
});
