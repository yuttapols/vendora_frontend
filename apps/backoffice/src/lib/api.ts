import { createApiClient, createRefresher, unwrap, type ApiClient } from '@vendora/api-client';
import type { AuthApi } from './auth-store';
import { currentLocale } from './i18n';

const CLIENT_VERSION = import.meta.env.VITE_APP_VERSION ?? '0.0.0';

interface SessionBinding {
  getToken: () => string | null;
  onToken: (token: string) => void;
  onExpired: () => void;
}

let session: SessionBinding = { getToken: () => null, onToken: () => {}, onExpired: () => {} };

/** auth-store hands over its token accessors here, so this module never imports the store. */
export function bindSession(binding: SessionBinding): void {
  session = binding;
}

const common = {
  baseUrl: '',
  locale: currentLocale,
  client: 'backoffice',
  clientVersion: CLIENT_VERSION,
} as const;

// Refresh and login go through a client that never refreshes itself, or a 401 on /auth/refresh would loop.
const sessionApi = createApiClient({
  ...common,
  getAccessToken: () => null,
  refresh: async () => null,
  onSessionExpired: () => {},
});

const refresh = createRefresher(async () => {
  try {
    const token = unwrap(await sessionApi.POST('/api/v1/auth/refresh', { body: {} }))?.accessToken;
    if (!token) return null;
    session.onToken(token);
    return token;
  } catch {
    return null;
  }
});

export const api: ApiClient = createApiClient({
  ...common,
  getAccessToken: () => session.getToken(),
  refresh,
  onSessionExpired: () => session.onExpired(),
});

export const authApi: AuthApi = {
  refresh,
  async me() {
    return unwrap(await api.GET('/api/v1/auth/me')) ?? {};
  },
  async login(email, password) {
    return unwrap(await sessionApi.POST('/api/v1/auth/login', { body: { email, password } })) ?? {};
  },
  async logout() {
    // Needs the Bearer token (and a refresh if it just expired) or the server keeps the refresh token alive.
    await api.POST('/api/v1/auth/logout', { body: {} });
  },
};
