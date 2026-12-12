import { ApiError } from '@vendora/api-client';
import { describe, expect, it, vi } from 'vitest';
import { meFixture } from '../test/fixtures';
import { createAuthStore, type AuthApi } from './auth-store';

function fakeApi(overrides: Partial<AuthApi> = {}): AuthApi {
  return {
    refresh: vi.fn(async () => 'access-1'),
    me: vi.fn(async () => meFixture('ADMIN_COMPANY', ['QUEUE_ORDERING'])),
    login: vi.fn(async () => ({ accessToken: 'access-2', expiresIn: 900 })),
    logout: vi.fn(async () => undefined),
    ...overrides,
  };
}

describe('auth store', () => {
  it('starts booting', () => {
    expect(createAuthStore(fakeApi()).getState().status).toBe('booting');
  });

  it('bootstrap_refreshSuccess_loadsMe', async () => {
    const api = fakeApi();
    const store = createAuthStore(api);
    await store.getState().bootstrap();
    const s = store.getState();
    expect(s.status).toBe('authenticated');
    expect(s.accessToken).toBe('access-1');
    expect(s.me?.user?.role).toBe('ADMIN_COMPANY');
    expect(api.me).toHaveBeenCalledTimes(1);
  });

  it('bootstrap_refreshFails_becomesAnonymous', async () => {
    const api = fakeApi({ refresh: vi.fn(async () => null) });
    const store = createAuthStore(api);
    await store.getState().bootstrap();
    expect(store.getState()).toMatchObject({ status: 'anonymous', accessToken: null, me: null });
    expect(api.me).not.toHaveBeenCalled();
  });

  it('bootstrap_meRefused_becomesAnonymous', async () => {
    const refused = new ApiError(401, '401', 'login', null);
    const store = createAuthStore(fakeApi({ me: vi.fn(async () => Promise.reject(refused)) }));
    await store.getState().bootstrap();
    expect(store.getState()).toMatchObject({ status: 'anonymous', accessToken: null });
  });

  it('bootstrap_serverUnreachable_canBeRetriedWithoutLoggingOut', async () => {
    const refresh = vi
      .fn<AuthApi['refresh']>()
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockRejectedValueOnce(new ApiError(429, 'ER-000-007', 'slow down', null))
      .mockResolvedValue('access-1');
    const store = createAuthStore(fakeApi({ refresh }));
    await store.getState().bootstrap();
    expect(store.getState().status).toBe('unreachable');
    await store.getState().bootstrap();
    expect(store.getState().status).toBe('unreachable');
    await store.getState().bootstrap();
    expect(store.getState().status).toBe('authenticated');
  });

  it('login_setsSessionAndLoadsMe', async () => {
    const api = fakeApi();
    const store = createAuthStore(api);
    await store.getState().login('owner@shop.test', 'secret123');
    expect(api.login).toHaveBeenCalledWith('owner@shop.test', 'secret123');
    expect(store.getState()).toMatchObject({ status: 'authenticated', accessToken: 'access-2' });
  });

  it('adoptSession_keepsTokenAndLoadsMe', async () => {
    const api = fakeApi();
    const store = createAuthStore(api);
    await store.getState().adoptSession({ accessToken: 'from-verify' });
    expect(store.getState()).toMatchObject({ status: 'authenticated', accessToken: 'from-verify' });
    expect(api.me).toHaveBeenCalledTimes(1);
  });

  it('logout_clearsTokenFromMemory', async () => {
    const api = fakeApi();
    const store = createAuthStore(api);
    await store.getState().bootstrap();
    await store.getState().logout();
    expect(api.logout).toHaveBeenCalledTimes(1);
    expect(store.getState()).toMatchObject({ status: 'anonymous', accessToken: null, me: null });
  });

  it('logout_serverNotReached_failsAndKeepsSession', async () => {
    // the refresh cookie is still valid, so the next person at this computer would be logged in
    const store = createAuthStore(fakeApi({ logout: vi.fn(async () => Promise.reject(new Error('down'))) }));
    await store.getState().bootstrap();
    await expect(store.getState().logout()).rejects.toThrow('down');
    expect(store.getState()).toMatchObject({ status: 'authenticated', accessToken: 'access-1' });
  });

  it('logout_sessionAlreadyGone_countsAsLoggedOut', async () => {
    const gone = new ApiError(401, '401', 'login', null);
    const store = createAuthStore(fakeApi({ logout: vi.fn(async () => Promise.reject(gone)) }));
    await store.getState().bootstrap();
    await store.getState().logout();
    expect(store.getState()).toMatchObject({ status: 'anonymous', accessToken: null, me: null });
  });

  it('adoptSession_meFails_neverMixesOldUserWithNewToken', async () => {
    const me = vi.fn(async () => meFixture('ADMIN_COMPANY'));
    const store = createAuthStore(fakeApi({ me }));
    await store.getState().bootstrap();
    me.mockRejectedValueOnce(new TypeError('offline'));
    await expect(store.getState().adoptSession({ accessToken: 'other-user' })).rejects.toThrow('offline');
    expect(store.getState()).toMatchObject({ status: 'anonymous', me: null });
  });

  it('neverPersistsTokenToWebStorage', async () => {
    const store = createAuthStore(fakeApi());
    await store.getState().bootstrap();
    const dump = JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage });
    expect(dump).not.toContain('access-1');
  });
});
