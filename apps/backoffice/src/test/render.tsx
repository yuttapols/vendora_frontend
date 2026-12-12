import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { Popups } from '../app/Popups';
import { Toasts } from '../app/Toasts';

export function LocationProbe() {
  const loc = useLocation();
  return <p data-testid="where">{loc.pathname + loc.search}</p>;
}

/** Router + a fresh QueryClient (no retries) around one route. */
export function renderRoute(
  element: ReactElement,
  { path = '/', at = path }: { path?: string; at?: string } = {},
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[at]}>
        <Routes>
          <Route path={path} element={element} />
          <Route path="*" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
      <Popups />
      <Toasts />
    </QueryClientProvider>,
  );
}
