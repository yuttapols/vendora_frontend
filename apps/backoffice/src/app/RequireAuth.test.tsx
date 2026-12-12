import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { authStore } from '../lib/auth-store';
import { meFixture } from '../test/fixtures';
import { RequireAuth } from './RequireAuth';

function Where() {
  const loc = useLocation();
  return <p data-testid="where">{loc.pathname + loc.search}</p>;
}

function renderAt(path: string, roles?: ('SUPER_ADMIN' | 'ADMIN_COMPANY' | 'EMPLOYEE')[]) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<RequireAuth roles={roles} />}>
          <Route path="/settings/theme" element={<p>secret page</p>} />
        </Route>
        <Route path="/login" element={<Where />} />
        <Route path="/403" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('RequireAuth', () => {
  beforeEach(() => authStore.setState({ status: 'booting', accessToken: null, me: null }));

  it('RequireAuth_whileBooting_showsSplashNotRedirect', () => {
    renderAt('/settings/theme');
    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.queryByTestId('where')).toBeNull();
    expect(screen.queryByText('secret page')).toBeNull();
  });

  it('RequireAuth_anonymous_redirectsWithNext', () => {
    authStore.setState({ status: 'anonymous' });
    renderAt('/settings/theme?tab=colors');
    const next = new URLSearchParams(screen.getByTestId('where').textContent.split('?')[1]).get('next');
    expect(screen.getByTestId('where').textContent.startsWith('/login?')).toBe(true);
    expect(next).toBe('/settings/theme?tab=colors');
  });

  it('RequireAuth_wrongRole_goesTo403', () => {
    authStore.setState({ status: 'authenticated', accessToken: 't', me: meFixture('EMPLOYEE') });
    renderAt('/settings/theme', ['ADMIN_COMPANY']);
    expect(screen.getByTestId('where').textContent).toBe('/403');
  });

  it('RequireAuth_authenticated_rendersPage', () => {
    authStore.setState({ status: 'authenticated', accessToken: 't', me: meFixture('ADMIN_COMPANY') });
    renderAt('/settings/theme', ['ADMIN_COMPANY']);
    expect(screen.getByText('secret page')).toBeTruthy();
  });
});
