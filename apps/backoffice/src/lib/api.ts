import { ApiError, createApiClient, createRefresher, unwrap, type ApiClient } from '@vendora/api-client';
import type { AuthApi } from './auth-store';
import { currentLocale } from './i18n';

const CLIENT_VERSION = import.meta.env.VITE_APP_VERSION ?? '0.0.0';

interface SessionBinding {
  getToken: () => string | null;
  getUserId: () => number | undefined;
  onToken: (token: string) => void;
  onExpired: () => void;
  onUserChanged: () => void;
}

let session: SessionBinding = {
  getToken: () => null,
  getUserId: () => undefined,
  onToken: () => {},
  onExpired: () => {},
  onUserChanged: () => {},
};

/** auth-store hands over its token accessors here, so this module never imports the store. */
export function bindSession(binding: SessionBinding): void {
  session = binding;
}

/** The server said no to this session. Offline, busy (429) and 5xx say nothing about it. */
export function isRefused(error: unknown): boolean {
  return error instanceof ApiError && error.status < 500 && error.status !== 429;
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

/** Null when the session is over; throws when the server could not answer, so nobody is logged out for that. */
const refresh = createRefresher(async () => {
  let result;
  try {
    result = unwrap(await sessionApi.POST('/api/v1/auth/refresh', { body: {} }));
  } catch (error) {
    if (isRefused(error)) return null;
    throw error;
  }
  if (!result?.accessToken) return null;
  // The cookie is shared by all tabs. If another tab logged in as someone else, repeating this tab's
  // request with their token would write one shop's form into the other shop.
  const userId = session.getUserId();
  if (userId !== undefined && result.user?.id !== userId) {
    session.onUserChanged();
    throw new Error('the session now belongs to another user');
  }
  session.onToken(result.accessToken);
  return result.accessToken;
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
