import { ApiError } from '@vendora/api-client';
import { Toaster } from '@vendora/ui';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authStore } from '../lib/auth-store';
import { meFixture } from '../test/fixtures';
import { LocationProbe } from '../test/render';
import { TopBar } from './TopBar';

const originalLogout = authStore.getState().logout;

function renderBar() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<TopBar title="หน้าหลัก" onOpenMenu={() => {}} />} />
        <Route path="*" element={<LocationProbe />} />
      </Routes>
      <Toaster />
    </MemoryRouter>,
  );
}

describe('TopBar', () => {
  beforeEach(() =>
    authStore.setState({ status: 'authenticated', accessToken: 't', me: meFixture('ADMIN_COMPANY') }),
  );
  afterEach(() => authStore.setState({ logout: originalLogout }));

  it('logout_failed_staysAndSaysSo', async () => {
    const busy = new ApiError(503, '503', 'ระบบไม่ว่าง', null);
    authStore.setState({ logout: vi.fn(async () => Promise.reject(busy)) });
    renderBar();
    await userEvent.click(screen.getByRole('button', { name: 'ออกจากระบบ' }));
    expect(await screen.findByText('ระบบไม่ว่าง')).toBeTruthy();
    expect(screen.queryByTestId('where')).toBeNull();
  });

  it('logout_done_goesToLogin', async () => {
    authStore.setState({ logout: vi.fn(async () => {}) });
    renderBar();
    await userEvent.click(screen.getByRole('button', { name: 'ออกจากระบบ' }));
    expect((await screen.findByTestId('where')).textContent).toBe('/login');
  });
});
