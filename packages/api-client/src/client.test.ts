import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { createApiClient, unwrap, type ApiClientOptions } from './client';
import { ApiError } from './errors';
import { BASE, server, withMockServer } from './test-server';

withMockServer();

function client(overrides: Partial<ApiClientOptions> = {}) {
  return createApiClient({
    baseUrl: BASE,
    getAccessToken: () => 'access-1',
    refresh: async () => null,
    onSessionExpired: () => {},
    locale: () => 'th',
    client: 'backoffice',
    clientVersion: '0.1.0',
    ...overrides,
  });
}

const ok = (data: unknown) =>
  HttpResponse.json({ status: 'C', errorCode: '0000', errorDesc: 'SUCCESS', data });
const fail = (status: number, body: Record<string, unknown>) =>
  HttpResponse.json({ status: 'E', errorDesc: 'x', ...body }, { status });

describe('createApiClient', () => {
  it('unwrapsDataOnSuccess', async () => {
    server.use(http.get(`${BASE}/api/v1/auth/me`, () => ok({ user: { id: 7 } })));
    const me = unwrap(await client().GET('/api/v1/auth/me'));
    expect(me?.user?.id).toBe(7);
  });

  it('throwsApiErrorWithDisplayMessageOnStatusE', async () => {
    server.use(
      http.post(`${BASE}/api/v1/signup`, () =>
        fail(409, { errorCode: 'ER-002-001', displayMessage: 'ชื่อร้านนี้ถูกใช้แล้ว', requestId: 'r-1' }),
      ),
    );
    const error = await client()
      .POST('/api/v1/signup', { body: {} as never })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 409,
      errorCode: 'ER-002-001',
      displayMessage: 'ชื่อร้านนี้ถูกใช้แล้ว',
      requestId: 'r-1',
    });
  });

  it('fieldErrors_mapsValidationDetails', async () => {
    server.use(
      http.post(`${BASE}/api/v1/auth/login`, () =>
        fail(400, {
          errorCode: 'ER-000-001',
          displayMessage: 'check',
          data: { fieldErrors: [{ field: 'email', code: 'NotBlank', message: 'x' }] },
        }),
      ),
    );
    const error = (await client()
      .POST('/api/v1/auth/login', { body: { email: '', password: '' } })
      .catch((e: unknown) => e)) as ApiError;
    expect(error.fieldErrors()).toEqual({ email: 'x' });
  });

  it('rateLimited_exposesRetryAfterSeconds', async () => {
    server.use(
      http.post(`${BASE}/api/v1/auth/login`, () =>
        HttpResponse.json(
          { status: 'E', errorCode: 'ER-000-007', displayMessage: 'ช้าลงหน่อย' },
          { status: 429, headers: { 'Retry-After': '42' } },
        ),
      ),
    );
    const error = (await client()
      .POST('/api/v1/auth/login', { body: { email: 'a@b.co', password: 'x' } })
      .catch((e: unknown) => e)) as ApiError;
    expect(error.retryAfter).toBe(42);
  });

  it('on401_refreshesOnceAndRetries', async () => {
    const seen: (string | null)[] = [];
    server.use(
      http.get(`${BASE}/api/v1/auth/me`, ({ request }) => {
        seen.push(request.headers.get('Authorization'));
        return seen.length === 1
          ? fail(401, { errorCode: 'ER-001-005', displayMessage: 'expired' })
          : ok({ user: { id: 1 } });
      }),
    );
    let token = 'old';
    const refresh = vi.fn(async () => (token = 'new'));
    const me = unwrap(await client({ getAccessToken: () => token, refresh }).GET('/api/v1/auth/me'));
    expect(me?.user?.id).toBe(1);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(seen).toEqual(['Bearer old', 'Bearer new']);
  });

  it('refreshFails_callsOnSessionExpired', async () => {
    server.use(
      http.get(`${BASE}/api/v1/auth/me`, () => fail(401, { errorCode: '401', displayMessage: 'login' })),
    );
    const onSessionExpired = vi.fn();
    const error = await client({ refresh: async () => null, onSessionExpired })
      .GET('/api/v1/auth/me')
      .catch((e: unknown) => e);
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
    expect(error).toMatchObject({ status: 401 });
  });

  it('wrongPassword401_isNotRefreshed', async () => {
    server.use(
      http.post(`${BASE}/api/v1/auth/login`, () =>
        fail(401, { errorCode: 'ER-001-001', displayMessage: 'wrong' }),
      ),
    );
    const refresh = vi.fn(async () => 'x');
    await client({ refresh })
      .POST('/api/v1/auth/login', { body: { email: 'a@b.c', password: 'x' } })
      .catch(() => undefined);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('everyRequestSendsLocaleRequestIdClientHeaders', async () => {
    let headers = new Headers();
    server.use(
      http.get(`${BASE}/api/v1/public/health`, ({ request }) => {
        headers = request.headers;
        return ok({ status: 'UP' });
      }),
    );
    await client().GET('/api/v1/public/health');
    expect(headers.get('Accept-Language')).toBe('th');
    expect(headers.get('X-Requested-With')).toBe('vendora');
    expect(headers.get('X-Client')).toBe('backoffice');
    expect(headers.get('X-Client-Version')).toBe('0.1.0');
    expect(headers.get('Authorization')).toBe('Bearer access-1');
    expect(headers.get('X-Request-Id')).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('localeSwitch_nextRequestUsesNewLanguage', async () => {
    const langs: (string | null)[] = [];
    const ids: (string | null)[] = [];
    server.use(
      http.get(`${BASE}/api/v1/public/health`, ({ request }) => {
        langs.push(request.headers.get('Accept-Language'));
        ids.push(request.headers.get('X-Request-Id'));
        return ok({});
      }),
    );
    let locale: 'th' | 'en' = 'th';
    const api = client({ locale: () => locale, getAccessToken: () => null });
    await api.GET('/api/v1/public/health');
    locale = 'en';
    await api.GET('/api/v1/public/health');
    expect(langs).toEqual(['th', 'en']);
    expect(ids[0]).not.toBe(ids[1]);
  });
});
