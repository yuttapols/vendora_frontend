import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@vendora/ui';
import { useEffect, useState, type ReactNode } from 'react';
import { Popups } from './Popups';
import { authStore } from '../lib/auth-store';
import i18n, { applyAccountLocale, currentLocale } from '../lib/i18n';
import { loadMessages } from '../lib/messages';
import { applyColorScheme, applyTheme, storedColorScheme } from '../lib/theme';

/** Keeps the page in step with the session: cached data, shop theme, account locale, OS colour scheme. */
function useSessionEffects(queryClient: QueryClient) {
  useEffect(() => {
    applyTheme(authStore.getState().me?.company?.theme);
    return authStore.subscribe((state, prev) => {
      if (state.me === prev.me) return;
      // Query keys do not name the user, so the next one must start with an empty cache.
      if (state.me?.user?.id !== prev.me?.user?.id) queryClient.clear();
      applyTheme(state.me?.company?.theme);
      if (state.me) applyAccountLocale(state.me.user?.locale);
    });
  }, [queryClient]);

  useEffect(() => {
    void loadMessages(currentLocale());
    const onLanguage = () => void loadMessages(currentLocale());
    i18n.on('languageChanged', onLanguage);
    return () => i18n.off('languageChanged', onLanguage);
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
  useSessionEffects(queryClient);
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Popups />
      <Toaster position="top-center" richColors />
    </QueryClientProvider>
  );
}
