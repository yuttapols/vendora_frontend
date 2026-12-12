import { ApiError } from '@vendora/api-client';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Toasts } from '../app/Toasts';
import { Popups } from '../app/Popups';
import { authStore } from '../lib/auth-store';
import { meFixture } from '../test/fixtures';
import { LocationProbe } from '../test/render';
import { AppShell } from './AppShell';

vi.mock('../lib/api', async (original) => ({
  ...(await original<typeof import('../lib/api')>()),
  authApi: { logout: vi.fn(async () => {}) },
}));

const originalLogout = authStore.getState().logout;

function renderBar() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<AppShell />} />
        <Route path="*" element={<LocationProbe />} />
      </Routes>
      <Popups />
      <Toasts />
    </MemoryRouter>,
  );
}

const clickLogout = async () => {
  await userEvent.click(screen.getByRole('button', { name: 'บัญชีของฉัน' }));
  await userEvent.click(await screen.findByRole('menuitem', { name: 'ออกจากระบบ' }));
};
const answer = async (name: string) =>
  userEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name }));

describe('log out', () => {
  beforeEach(() =>
    authStore.setState({ status: 'authenticated', accessToken: 't', me: meFixture('ADMIN_COMPANY') }),
  );
  afterEach(() => {
    authStore.setState({ logout: originalLogout });
    vi.restoreAllMocks();
  });

  it('logout_failed_staysAndSaysSo', async () => {
    const busy = new ApiError(503, '503', 'ระบบไม่ว่าง', null);
    authStore.setState({ logout: vi.fn(async () => Promise.reject(busy)) });
    renderBar();
    await clickLogout();
    await answer('ออกจากระบบ');
    expect(await screen.findByText('ระบบไม่ว่าง')).toBeTruthy();
    expect(screen.queryByTestId('where')).toBeNull();
  });

  it('logout_done_leavesForTheLandingPage', async () => {
    const leave = vi.spyOn(window.location, 'replace').mockImplementation(() => {});
    renderBar();
    await clickLogout();
    expect(leave).not.toHaveBeenCalled();
    await answer('ออกจากระบบ');
    await vi.waitFor(() => expect(leave).toHaveBeenCalledExactlyOnceWith('/'));
    // Still the splash, so the login form does not show up on the way out.
    expect(authStore.getState()).toMatchObject({ status: 'booting', accessToken: null, me: null });
  });

  it('logout_asksFirst_cancelStaysLoggedIn', async () => {
    const logout = vi.fn(async () => {});
    authStore.setState({ logout });
    renderBar();
    await clickLogout();
    expect(await screen.findByRole('alertdialog', { name: 'ออกจากระบบใช่ไหม' })).toBeTruthy();
    expect(logout).not.toHaveBeenCalled();
    await answer('ยกเลิก');
    expect(logout).not.toHaveBeenCalled();
    expect(screen.queryByTestId('where')).toBeNull();
  });
});
