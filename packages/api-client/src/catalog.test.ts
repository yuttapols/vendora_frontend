import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { createApiClient, unwrap } from './client';
import { ApiError } from './errors';
import { BASE, server, withMockServer } from './test-server';

withMockServer();

const client = () =>
  createApiClient({
    baseUrl: BASE,
    getAccessToken: () => 't',
    refresh: async () => null,
    onSessionExpired: () => {},
    locale: () => 'th',
    client: 'backoffice',
    clientVersion: '0.2.0',
  });

const ok = (data: unknown) => HttpResponse.json({ status: 'C', errorCode: '0000', data });

describe('catalog paths follow the design contract', () => {
  it('productList_sendsFiltersAsQueryParams', async () => {
    let url: URL | undefined;
    server.use(
      http.get(`${BASE}/api/v1/admin/catalog/products`, ({ request }) => {
        url = new URL(request.url);
        return ok({ items: [{ id: 1, name: 'ลาเต้' }], page: 0, size: 20, totalItems: 1 });
      }),
    );
    const page = unwrap(
      await client().GET('/api/v1/admin/catalog/products', {
        params: { query: { q: '50% off', categoryId: 3, lowStock: true, page: 2, size: 20 } },
      }),
    );
    expect(page?.items?.[0]?.name).toBe('ลาเต้');
    expect(url?.searchParams.get('q')).toBe('50% off');
    expect(url?.searchParams.get('categoryId')).toBe('3');
    expect(url?.searchParams.get('lowStock')).toBe('true');
  });

  it('productPut_sendsVersion_andConflictIsAnApiError', async () => {
    let body: unknown;
    server.use(
      http.put(`${BASE}/api/v1/admin/catalog/products/7`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(
          { status: 'E', errorCode: 'ER-000-005', displayMessage: 'ข้อมูลถูกแก้ไขโดยผู้อื่น' },
          { status: 409 },
        );
      }),
    );
    const error = await client()
      .PUT('/api/v1/admin/catalog/products/{id}', {
        params: { path: { id: 7 } },
        body: {
          categoryId: 1,
          name: 'ลาเต้',
          nameEn: null,
          description: null,
          descriptionEn: null,
          sku: null,
          priceSatang: 6500,
          available: true,
          trackStock: false,
          lowStockThreshold: 5,
          sortOrder: 0,
          version: 3,
        },
      })
      .catch((e: unknown) => e);
    expect(body).toMatchObject({ version: 3, priceSatang: 6500 });
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).errorCode).toBe('ER-000-005');
  });

  it('stockAdjust_outOfRange_carriesCurrentStock', async () => {
    server.use(
      http.post(`${BASE}/api/v1/admin/stock/5/adjust`, () =>
        HttpResponse.json(
          { status: 'E', errorCode: 'ER-003-008', displayMessage: 'x', data: { stockQty: 2 } },
          { status: 409 },
        ),
      ),
    );
    const error = await client()
      .POST('/api/v1/admin/stock/{productId}/adjust', {
        params: { path: { productId: 5 } },
        body: { type: 'ADJUST', quantity: -3, note: 'แตก' },
      })
      .catch((e: unknown) => e);
    expect((error as ApiError).data).toEqual({ stockQty: 2 });
  });

  it('movements_passCursor', async () => {
    let cursor: string | null = null;
    server.use(
      http.get(`${BASE}/api/v1/admin/stock/movements`, ({ request }) => {
        cursor = new URL(request.url).searchParams.get('cursor');
        return ok({ items: [], nextCursor: null });
      }),
    );
    await client().GET('/api/v1/admin/stock/movements', {
      params: { query: { cursor: 'abc', reason: 'RESTOCK' } },
    });
    expect(cursor).toBe('abc');
  });
});
