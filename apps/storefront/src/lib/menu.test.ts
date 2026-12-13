// @vitest-environment node
// Node's own Request (as on the Next server) keeps the cache mode; happy-dom's drops it.
import { createApiClient } from '@vendora/api-client';
import { describe, expect, it } from 'vitest';
import { menuFixture } from '../test/menu';
import { fetchMenu, formatBaht, httpsImage, visibleCategories } from './menu';

function apiReturning(status: number, body: unknown) {
  const requests: Request[] = [];
  const api = createApiClient({
    baseUrl: 'http://api.test',
    locale: () => 'th',
    client: 'storefront',
    clientVersion: '0',
    getAccessToken: () => null,
    refresh: async () => null,
    onSessionExpired: () => {},
    fetch: async (request) => {
      requests.push(request);
      return Response.json(body, { status });
    },
  });
  return { api, requests };
}

describe('fetchMenu', () => {
  it('fetchMenu_asksInThePageLanguage_andNeverFromACache_C3', async () => {
    const { api, requests } = apiReturning(200, { status: 'C', data: menuFixture() });
    const result = await fetchMenu(api, 'baan-somtam', 'en');
    expect(result).toEqual({ state: 'ok', menu: menuFixture() });
    const url = new URL(requests[0]?.url ?? '');
    expect(url.pathname).toBe('/api/v1/public/shops/baan-somtam/menu');
    expect(url.searchParams.get('locale')).toBe('en');
    // A change in the back office must show within 5 seconds: no Next data cache, no revalidate window.
    expect(requests[0]?.cache).toBe('no-store');
  });

  it('fetchMenu_suspendedShopIs403_Q1', async () => {
    const { api } = apiReturning(403, { status: 'E', errorCode: 'ER-002-004' });
    expect(await fetchMenu(api, 'baan-somtam', 'th')).toEqual({ state: 'suspended' });
  });

  it('fetchMenu_unpublishedOrUnknownShopIs404_Q1', async () => {
    for (const errorCode of ['ER-002-005', 'ER-000-004']) {
      const { api } = apiReturning(404, { status: 'E', errorCode });
      expect(await fetchMenu(api, 'baan-somtam', 'th')).toEqual({ state: 'notFound' });
    }
  });

  it('fetchMenu_otherFailures_areUnavailable_notAnotherShopState', async () => {
    for (const [status, errorCode] of [
      [429, 'ER-000-007'],
      [500, 'ER-000-000'],
    ] as const) {
      const { api } = apiReturning(status, { status: 'E', errorCode });
      expect(await fetchMenu(api, 'baan-somtam', 'th')).toEqual({ state: 'unavailable' });
    }
  });

  it('fetchMenu_impossibleSlugNeverReachesTheApi', async () => {
    const { api, requests } = apiReturning(200, { status: 'C', data: menuFixture() });
    expect(await fetchMenu(api, '..%2Fconsole', 'th')).toEqual({ state: 'notFound' });
    expect(requests).toEqual([]);
  });
});

describe('menu helpers', () => {
  it('httpsImage_onlyHttpsUrls', () => {
    expect(httpsImage('https://res.cloudinary.com/demo/image/upload/t_product_400/v1/a')).toBe(
      'https://res.cloudinary.com/demo/image/upload/t_product_400/v1/a',
    );
    expect(httpsImage('http://res.cloudinary.com/demo/a')).toBeNull();
    expect(httpsImage('javascript:alert(1)')).toBeNull();
    expect(httpsImage('data:image/svg+xml,<svg onload=alert(1)>')).toBeNull();
    expect(httpsImage('//evil.test/a.png')).toBeNull();
    expect(httpsImage(undefined)).toBeNull();
  });

  it('formatBaht_satangToBaht_decimalsOnlyWhenThereAreSatang', () => {
    expect(formatBaht(6500, 'th')).toBe('฿65');
    expect(formatBaht(123450, 'en')).toBe('฿1,234.50');
    expect(formatBaht(0, 'th')).toBe('฿0');
  });

  it('visibleCategories_dropsEmptyOnes_Q3', () => {
    const menu = menuFixture();
    const withEmpty = { ...menu, categories: [...menu.categories, { id: 9, name: 'ว่าง', products: [] }] };
    expect(visibleCategories(withEmpty).map((c) => c.id)).toEqual(menu.categories.map((c) => c.id));
  });
});
