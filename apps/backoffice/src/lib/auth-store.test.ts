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

  it('bootstrap_meFails_becomesAnonymous', async () => {
    const store = createAuthStore(fakeApi({ me: vi.fn(async () => Promise.reject(new Error('x'))) }));
    await store.getState().bootstrap();
    expect(store.getState()).toMatchObject({ status: 'anonymous', accessToken: null });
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

  it('logout_clearsTokenEvenWhenServerFails', async () => {
    const store = createAuthStore(fakeApi({ logout: vi.fn(async () => Promise.reject(new Error('down'))) }));
    await store.getState().bootstrap();
    await store.getState().logout();
    expect(store.getState().accessToken).toBeNull();
  });

  it('neverPersistsTokenToWebStorage', async () => {
    const store = createAuthStore(fakeApi());
    await store.getState().bootstrap();
    const dump = JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage });
    expect(dump).not.toContain('access-1');
  });
});
