import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@vendora/ui';
import { useEffect, useState, type ReactNode } from 'react';
import { authStore } from '../lib/auth-store';
import { applyAccountLocale } from '../lib/i18n';
import { applyColorScheme, applyTheme, storedColorScheme } from '../lib/theme';

/** Keeps <html> in step with the session: shop theme, account locale, OS colour scheme. */
function useSessionEffects() {
  useEffect(() => {
    applyTheme(authStore.getState().me?.company?.theme);
    return authStore.subscribe((state, prev) => {
      if (state.me === prev.me) return;
      applyTheme(state.me?.company?.theme);
      if (state.me) applyAccountLocale(state.me.user?.locale);
    });
  }, []);

  useEffect(() => {
    applyColorScheme(storedColorScheme());
    const mql = matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyColorScheme(storedColorScheme());
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } },
      }),
  );
  useSessionEffects();
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster position="top-center" richColors />
    </QueryClientProvider>
  );
}
