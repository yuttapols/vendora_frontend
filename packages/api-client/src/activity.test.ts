import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { activity } from './activity';
import { createApiClient } from './client';
import { BASE, server, withMockServer } from './test-server';

withMockServer();
const api = createApiClient({
  baseUrl: BASE,
  getAccessToken: () => null,
  refresh: async () => null,
  onSessionExpired: () => {},
  locale: () => 'th',
  client: 'backoffice',
  clientVersion: '0.1.0',
});

/** What the page saw while the call was running, and afterwards. */
async function seen(call: () => Promise<unknown>) {
  const states: string[] = [];
  const stop = activity.subscribe(() => states.push(activity.current()));
  await call().catch(() => {});
  stop();
  return states;
}

describe('activity', () => {
  beforeEach(() => {
    vi.stubGlobal('window', {});
    server.use(
      http.all(`${BASE}/api/v1/*`, ({ request }) =>
        request.url.endsWith('/logout')
          ? HttpResponse.json({ status: 'E' }, { status: 500 })
          : HttpResponse.json({ status: 'C', data: {} }),
      ),
    );
  });

  it('activity_readAndWrite_areToldApart_andEnd', async () => {
    expect(await seen(() => api.GET('/api/v1/auth/me'))).toEqual(['read', 'idle']);
    expect(await seen(() => api.POST('/api/v1/auth/forgot-password', { body: { email: 'a@b.co' } }))).toEqual(
      ['write', 'idle'],
    );
  });

  it('activity_endsAfterAFailure', async () => {
    expect(await seen(() => api.POST('/api/v1/auth/logout', { body: {} }))).toEqual(['write', 'idle']);
  });

  it('activity_backgroundCalls_showNothing', async () => {
    expect(
      await seen(() => api.GET('/api/v1/public/messages', { params: { query: { locale: 'th' } } })),
    ).toEqual([]);
    expect(await seen(() => api.POST('/api/v1/auth/refresh', { body: {} }))).toEqual([]);
  });
});
