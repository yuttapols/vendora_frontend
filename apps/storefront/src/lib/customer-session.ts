import {
  ApiError,
  createApiClient,
  createRefresher,
  unwrap,
  type ApiClient,
  type components,
} from '@vendora/api-client';
import { CLIENT_VERSION, pageLocale } from './api';
import { apiOrigin } from './api-origin';

type Schemas = components['schemas'];
export type Customer = Schemas['CustomerMeDto'];
export interface CustomerState {
  status: 'unknown' | 'guest' | 'member';
  customer: Customer | null;
}

export const UNKNOWN: CustomerState = { status: 'unknown', customer: null };
const GUEST: CustomerState = { status: 'guest', customer: null };

/**
 * "This browser has logged in here before": saves guests a refresh call that can only fail. It is not a
 * credential. Storage can be blocked, in which case every visit starts as a guest.
 */
function loginHint(slug: string) {
  const key = `vendora.member.${slug}`;
  const attempt = <T>(action: () => T): T | null => {
    try {
      return action();
    } catch {
      return null;
    }
  };
  return {
    exists: () => attempt(() => localStorage.getItem(key)) !== null,
    save: () => attempt(() => localStorage.setItem(key, '1')),
    clear: () => attempt(() => localStorage.removeItem(key)),
  };
}

/** A customer is a member of one shop, so each shop has its own session; the token stays in memory. */
export function createCustomerSession(slug: string, fetch?: (request: Request) => Promise<Response>) {
  const hint = loginHint(slug);
  const path = { params: { path: { slug } } };
  const listeners = new Set<() => void>();
  let token: string | null = null;
  let state = UNKNOWN;

  function set(next: CustomerState, accessToken: string | null = null) {
    state = next;
    token = accessToken;
    listeners.forEach((l) => l());
  }
  function becomeGuest() {
    hint.clear();
    set(GUEST);
  }
  function becomeMember(result: Schemas['CustomerLoginResponse'] | undefined): string | null {
    if (!result?.accessToken) {
      becomeGuest();
      return null;
    }
    hint.save();
    set({ status: 'member', customer: result.customer ?? null }, result.accessToken);
    return result.accessToken;
  }

  const client = (refresh: () => Promise<string | null>): ApiClient =>
    createApiClient({
      baseUrl: apiOrigin(process.env.NEXT_PUBLIC_API_BASE),
      locale: pageLocale,
      client: 'storefront',
      clientVersion: CLIENT_VERSION,
      getAccessToken: () => token,
      refresh,
      onSessionExpired: () => {},
      ...(fetch ? { fetch } : {}),
    });
  // Login and refresh answer 401 themselves; only other calls may trigger a refresh.
  const open = client(async () => null);
  const refresh = createRefresher(async () => {
    try {
      const result = await open.POST('/api/v1/customer/shops/{slug}/refresh', path);
      return becomeMember(unwrap(result));
    } catch (error) {
      if (error instanceof ApiError && error.status < 500 && error.status !== 429) becomeGuest();
      else set(GUEST); // offline or busy: the next visit tries again
      return null;
    }
  });
  const api = client(refresh);

  return {
    api,
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    async restore() {
      if (state.status !== 'unknown') return;
      if (hint.exists()) await refresh();
      else set(GUEST);
    },
    async login(body: Schemas['CustomerLoginRequest']) {
      becomeMember(unwrap(await open.POST('/api/v1/customer/shops/{slug}/login', { ...path, body })));
    },
    async register(body: Schemas['CustomerRegisterRequest']) {
      becomeMember(unwrap(await open.POST('/api/v1/customer/shops/{slug}/register', { ...path, body })));
    },
    /** Fails loudly when the server was not reached: the refresh cookie would still be valid. */
    async logout() {
      try {
        await api.POST('/api/v1/customer/shops/{slug}/logout', path);
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 401)) throw error;
      }
      becomeGuest();
    },
    async forgotPassword(email: string) {
      await open.POST('/api/v1/customer/shops/{slug}/forgot-password', { ...path, body: { email } });
    },
    async resetPassword(resetToken: string, newPassword: string) {
      await open.POST('/api/v1/customer/shops/{slug}/reset-password', {
        ...path,
        body: { token: resetToken, newPassword },
      });
    },
  };
}

export type CustomerSession = ReturnType<typeof createCustomerSession>;

const sessions = new Map<string, CustomerSession>();

/** The session of this tab for one shop (browser only). */
export function customerSession(slug: string): CustomerSession {
  let session = sessions.get(slug);
  if (!session) {
    session = createCustomerSession(slug);
    sessions.set(slug, session);
  }
  return session;
}
