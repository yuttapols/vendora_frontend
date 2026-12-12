import { ApiError, type components } from '@vendora/api-client';
import { useStore } from 'zustand';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { authApi, bindSession, isRefused } from './api';

export type MeResponse = components['schemas']['MeResponse'];
export type LoginResponse = components['schemas']['LoginResponse'];
/** `unreachable`: the server could not say whether there is a session; bootstrap() tries again. */
export type AuthStatus = 'booting' | 'unreachable' | 'anonymous' | 'authenticated';

/** The HTTP side of auth, injected so the store can be tested without a server. */
export interface AuthApi {
  /** Rotates the `rt` cookie; resolves the new token, null when there is no valid session; throws when unreachable. */
  refresh(): Promise<string | null>;
  me(): Promise<MeResponse>;
  login(email: string, password: string): Promise<Pick<LoginResponse, 'accessToken' | 'expiresIn'>>;
  logout(): Promise<void>;
}

export interface AuthState {
  status: AuthStatus;
  /** Memory only: never written to localStorage/sessionStorage (doc 08 §2). */
  accessToken: string | null;
  me: MeResponse | null;
  bootstrap(): Promise<void>;
  login(email: string, password: string): Promise<void>;
  /**
   * Ends on the splash; the caller then leaves this app.
   * Fails when the server was not reached: the refresh cookie would still be valid.
   */
  logout(): Promise<void>;
  /** A session handed out by verify-email / accept-invite: keep the token, then load /auth/me. */
  adoptSession(session: Pick<LoginResponse, 'accessToken'>): Promise<void>;
  /** Called when a refresh failed mid-session. */
  expire(): void;
}

const SIGNED_OUT = { status: 'anonymous', accessToken: null, me: null } as const;

export function createAuthStore(api: AuthApi): StoreApi<AuthState> {
  return createStore<AuthState>()((set, get) => ({
    status: 'booting',
    accessToken: null,
    me: null,

    async bootstrap() {
      set({ status: 'booting' });
      try {
        const token = await api.refresh();
        if (!token) {
          set(SIGNED_OUT);
          return;
        }
        set({ accessToken: token });
        const me = await api.me();
        set({ me, status: 'authenticated' });
      } catch (error) {
        set(isRefused(error) ? SIGNED_OUT : { ...SIGNED_OUT, status: 'unreachable' });
      }
    },

    async login(email, password) {
      await get().adoptSession(await api.login(email, password));
    },

    async adoptSession(session) {
      // `me` first becomes empty: the previous user's data must never sit beside the new user's token
      set({ ...SIGNED_OUT, accessToken: session.accessToken ?? null });
      const me = await api.me();
      set({ me, status: 'authenticated' });
    },

    async logout() {
      try {
        await api.logout();
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 401)) throw error;
      }
      // Not `anonymous`: the caller leaves for the landing page, and the login form must not flash by.
      set({ ...SIGNED_OUT, status: 'booting' });
    },

    expire() {
      set(SIGNED_OUT);
    },
  }));
}

export const authStore = createAuthStore(authApi);

bindSession({
  getToken: () => authStore.getState().accessToken,
  getUserId: () => authStore.getState().me?.user?.id,
  onToken: (token) => authStore.setState({ accessToken: token }),
  onExpired: () => authStore.getState().expire(),
  onUserChanged: () => {
    authStore.setState({ ...SIGNED_OUT, status: 'booting' });
    location.reload();
  },
});

export function useAuth<T>(selector: (state: AuthState) => T): T {
  return useStore(authStore, selector);
}
