import { createApiClient } from '@vendora/api-client';
import { describe, expect, it } from 'vitest';
import { bkk, shopFixture } from '../test/shop';
import { fetchShop, shopLocale } from './shop';
import { closingTime, nextOpening, todayIn } from './shop-hours';

function apiReturning(status: number, body: unknown) {
  const calls: string[] = [];
  const api = createApiClient({
    baseUrl: 'http://api.test',
    locale: () => 'th',
    client: 'storefront',
    clientVersion: '0',
    getAccessToken: () => null,
    refresh: async () => null,
    onSessionExpired: () => {},
    fetch: async (request) => {
      calls.push(request.url);
      return Response.json(body, { status });
    },
  });
  return { api, calls };
}

describe('fetchShop', () => {
  it('fetchShop_hiddenOrUnknownShopIsNull', async () => {
    for (const errorCode of ['ER-002-005', 'ER-000-004']) {
      const { api } = apiReturning(404, { status: 'E', errorCode });
      expect(await fetchShop(api, 'baan-somtam')).toBeNull();
    }
  });

  it('fetchShop_impossibleSlugNeverReachesTheApi', async () => {
    const { api, calls } = apiReturning(200, { status: 'C', data: shopFixture() });
    expect(await fetchShop(api, '..%2Fconsole')).toBeNull();
    expect(await fetchShop(api, 'A B')).toBeNull();
    expect(calls).toEqual([]);
  });

  it('fetchShop_otherFailuresAreNotANotFound', async () => {
    const { api } = apiReturning(429, { status: 'E', errorCode: 'ER-000-007' });
    await expect(fetchShop(api, 'baan-somtam')).rejects.toMatchObject({ status: 429 });
  });

  it('shopLocale_ignoresUnknownValues', () => {
    expect(shopLocale(shopFixture({ defaultLocale: 'en' }))).toBe('en');
    expect(shopLocale(shopFixture({ defaultLocale: 'jp' }))).toBe('th');
    expect(shopLocale(null)).toBeUndefined();
  });
});

describe('shop hours', () => {
  const { hours } = shopFixture();
  const tz = 'Asia/Bangkok';

  it('today_followsTheShopTimezone', () => {
    const monday1am = bkk(1, '01:00'); // still Sunday in UTC
    expect(todayIn(tz, monday1am)).toBe(1);
    expect(todayIn('UTC', monday1am)).toBe(7);
  });

  it('closing_afterMidnightBelongsToYesterday', () => {
    expect(closingTime(hours, tz, bkk(1, '12:00'))).toBe('20:00');
    expect(closingTime(hours, tz, bkk(5, '23:00'))).toBe('02:00');
    expect(closingTime(hours, tz, bkk(6, '01:00'))).toBe('02:00');
  });

  it('nextOpening_todayTomorrowOrLater', () => {
    expect(nextOpening(hours, tz, bkk(1, '07:00'))).toEqual({ inDays: 0, day: 1, open: '09:00' });
    expect(nextOpening(hours, tz, bkk(1, '21:00'))).toEqual({ inDays: 1, day: 2, open: '09:00' });
    expect(nextOpening(hours, tz, bkk(6, '21:00'))).toEqual({ inDays: 2, day: 1, open: '09:00' });
    expect(
      nextOpening(
        hours?.map((h) => ({ ...h, closed: true })),
        tz,
        bkk(1, '07:00'),
      ),
    ).toBeNull();
  });
});
