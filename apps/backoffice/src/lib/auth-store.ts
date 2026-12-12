import type { components } from '@vendora/api-client';
import { useStore } from 'zustand';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { authApi, bindSession } from './api';

export type MeResponse = components['schemas']['MeResponse'];
export type LoginResponse = components['schemas']['LoginResponse'];
export type AuthStatus = 'booting' | 'anonymous' | 'authenticated';

/** The HTTP side of auth, injected so the store can be tested without a server. */
export interface AuthApi {
  /** Rotates the `rt` cookie; resolves the new access token, or null when there is no valid session. */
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
  logout(): Promise<void>;
  setSession(session: Pick<LoginResponse, 'accessToken'>): void;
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
      try {
        const token = await api.refresh();
        if (!token) {
          set(SIGNED_OUT);
          return;
        }
        set({ accessToken: token });
        const me = await api.me();
        set({ me, status: 'authenticated' });
      } catch {
        set(SIGNED_OUT);
      }
    },

    async login(email, password) {
      await get().adoptSession(await api.login(email, password));
    },

    async adoptSession(session) {
      get().setSession(session);
      const me = await api.me();
      set({ me, status: 'authenticated' });
    },

    async logout() {
      try {
        await api.logout();
      } catch {
        // The local session ends regardless; the server token expires on its own.
      } finally {
        set(SIGNED_OUT);
      }
    },

    setSession(session) {
      set({ accessToken: session.accessToken ?? null });
    },

    expire() {
      set(SIGNED_OUT);
    },
  }));
}

export const authStore = createAuthStore(authApi);

bindSession({
  getToken: () => authStore.getState().accessToken,
  onToken: (token) => authStore.setState({ accessToken: token }),
  onExpired: () => authStore.getState().expire(),
});

export function useAuth<T>(selector: (state: AuthState) => T): T {
  return useStore(authStore, selector);
}
