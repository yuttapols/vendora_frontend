import '@vendora/ui/fonts.css';
import './index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { Providers } from './app/providers';
import { createRouter } from './app/router';
import { authStore } from './lib/auth-store';
import { currentLocale } from './lib/i18n';
import { applyColorScheme, storedColorScheme } from '@vendora/ui/color-scheme';

applyColorScheme(storedColorScheme());
document.documentElement.lang = currentLocale();
// Once, before the first render: RequireAuth shows the splash until this settles.
void authStore.getState().bootstrap();
// Back button after logging out: the browser can bring this page back as it was, on the splash.
window.addEventListener('pageshow', (e) => {
  if (e.persisted && authStore.getState().status === 'booting') void authStore.getState().bootstrap();
});

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <Providers>
        <RouterProvider router={createRouter()} />
      </Providers>
    </StrictMode>,
  );
}
