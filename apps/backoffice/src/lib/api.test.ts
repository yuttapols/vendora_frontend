import { afterEach, describe, expect, it, vi } from 'vitest';
import { authStore } from './auth-store';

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
});
