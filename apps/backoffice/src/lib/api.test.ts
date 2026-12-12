import { afterEach, describe, expect, it, vi } from 'vitest';
import { meFixture } from '../test/fixtures';
import { api } from './api';
import { authStore } from './auth-store';

const json = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** /auth/me answers 401 for `access-old`; /auth/refresh answers whatever the test says. */
function stubServer(refresh: () => Response | Promise<Response>) {
  const tokens: (string | null)[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (request: Request) => {
      if (request.url.endsWith('/auth/refresh')) return refresh();
      tokens.push(request.headers.get('Authorization'));
      return request.headers.get('Authorization') === 'Bearer access-old'
        ? json(401, { status: 'E', errorCode: '401', displayMessage: 'login' })
        : json(200, { status: 'C', errorCode: '0000', data: {} });
    }),
  );
  return tokens;
}
const loggedIn = () =>
  authStore.setState({ status: 'authenticated', accessToken: 'access-old', me: meFixture('ADMIN_COMPANY') });

const ok = () =>
  new Response(JSON.stringify({ status: 'C', errorCode: '0000', data: null }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

describe('authApi over HTTP', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('logout_sendsBearerSoServerRevokesRefreshToken', async () => {
    const seen: Request[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: Request) => {
        seen.push(input);
        return ok();
      }),
    );
    authStore.setState({ status: 'authenticated', accessToken: 'access-live', me: null });
    await authStore.getState().logout();
    const logout = seen.find((r) => r.url.endsWith('/api/v1/auth/logout'));
    expect(logout?.headers.get('Authorization')).toBe('Bearer access-live');
    expect(logout?.headers.get('X-Requested-With')).toBe('vendora');
    expect(authStore.getState().accessToken).toBeNull();
  });

  it('refresh_sameUser_retriesWithNewToken', async () => {
    const tokens = stubServer(() =>
      json(200, { status: 'C', data: { accessToken: 'access-new', user: { id: 1 } } }),
    );
    loggedIn();
    await api.GET('/api/v1/auth/me');
    expect(tokens).toEqual(['Bearer access-old', 'Bearer access-new']);
    expect(authStore.getState().accessToken).toBe('access-new');
  });

  it('refresh_serverBusyOrOffline_keepsSession', async () => {
    for (const answer of [
      () => json(503, { status: 'E', errorCode: '503', displayMessage: 'busy' }),
      () => json(429, { status: 'E', errorCode: 'ER-000-007', displayMessage: 'slow down' }),
      () => Promise.reject(new TypeError('offline')),
    ]) {
      stubServer(answer);
      loggedIn();
      await expect(api.GET('/api/v1/auth/me')).rejects.toThrow();
      expect(authStore.getState()).toMatchObject({ status: 'authenticated' });
      expect(authStore.getState().me).not.toBeNull();
    }
  });

  it('refresh_refused_endsSession', async () => {
    stubServer(() => json(401, { status: 'E', errorCode: 'ER-001-005', displayMessage: 'login' }));
    loggedIn();
    await expect(api.GET('/api/v1/auth/me')).rejects.toThrow();
    expect(authStore.getState()).toMatchObject({ status: 'anonymous', accessToken: null, me: null });
  });

  it('refresh_cookieBelongsToAnotherUser_reloadsInsteadOfRetrying', async () => {
    // another tab logged in as someone else: this tab's form must not be saved into their shop
    const reload = vi.spyOn(location, 'reload').mockImplementation(() => {});
    const tokens = stubServer(() =>
      json(200, { status: 'C', data: { accessToken: 'access-b', user: { id: 2 } } }),
    );
    loggedIn();
    await expect(api.GET('/api/v1/auth/me')).rejects.toThrow();
    expect(tokens).toEqual(['Bearer access-old']);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(authStore.getState()).toMatchObject({ status: 'booting', accessToken: null, me: null });
    reload.mockRestore();
  });
});
