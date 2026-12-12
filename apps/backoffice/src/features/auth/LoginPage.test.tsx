import { ApiError, rememberLogin } from '@vendora/api-client';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Toasts } from '../../app/Toasts';
import { authStore } from '../../lib/auth-store';
import { meFixture } from '../../test/fixtures';
import * as authApi from './api';
import { LoginPage } from './LoginPage';

vi.mock('./api', () => ({ onboardingStatus: vi.fn() }));

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}

function renderLogin(path = '/login') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Where />} />
      </Routes>
      <Toasts />
    </MemoryRouter>,
  );
}

async function fillAndSubmit(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/อีเมล/), 'owner@shop.test');
  await user.type(screen.getByLabelText(/รหัสผ่าน/), 'Vendora2026');
  await user.click(screen.getByRole('button', { name: 'เข้าสู่ระบบ' }));
}

const originalLogin = authStore.getState().login;

describe('LoginPage', () => {
  beforeEach(() => authStore.setState({ status: 'anonymous', accessToken: null, me: null }));
  afterEach(() => {
    authStore.setState({ login: originalLogin });
    vi.useRealTimers();
  });

  it('logo_goesBackToTheLandingPage', () => {
    renderLogin();
    expect(screen.getByRole('link', { name: 'Vendora' }).getAttribute('href')).toBe('/');
  });

  it('login_success_navigatesToOnboardingWhenIncomplete', async () => {
    authStore.setState({
      login: vi.fn(async () => {
        authStore.setState({ status: 'authenticated', accessToken: 't', me: meFixture('ADMIN_COMPANY') });
      }),
    });
    vi.mocked(authApi.onboardingStatus).mockResolvedValue({ published: false });
    const user = userEvent.setup();
    renderLogin();
    await fillAndSubmit(user);
    expect((await screen.findByTestId('where')).textContent).toBe('/onboarding');
  });

  it('login_success_followsSafeNextWhenOnboarded', async () => {
    authStore.setState({
      login: vi.fn(async () => {
        authStore.setState({ status: 'authenticated', accessToken: 't', me: meFixture('ADMIN_COMPANY') });
      }),
    });
    vi.mocked(authApi.onboardingStatus).mockResolvedValue({ published: true });
    const user = userEvent.setup();
    renderLogin('/login?next=%2F%2Fevil.example');
    await fillAndSubmit(user);
    expect((await screen.findByTestId('where')).textContent).toBe('/');
  });

  it('login_locked_showsServerMessage', async () => {
    const message = 'บัญชีถูกล็อกชั่วคราว กรุณาลองใหม่ใน 15 นาที';
    authStore.setState({
      login: vi.fn(async () => Promise.reject(new ApiError(423, 'ER-001-002', message, null))),
    });
    const user = userEvent.setup();
    renderLogin();
    await fillAndSubmit(user);
    expect(await screen.findByText(message)).toBeTruthy();
  });

  it('login_rateLimited_disablesButtonForRetryAfter', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    authStore.setState({
      login: vi.fn(async () => Promise.reject(new ApiError(429, 'ER-000-007', 'ช้าลงหน่อย', null, 'r', 30))),
    });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderLogin();
    await fillAndSubmit(user);
    const button = await screen.findByRole('button', { name: /30/ });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    await act(async () => {
      vi.advanceTimersByTime(30_000);
    });
    expect((screen.getByRole('button', { name: 'เข้าสู่ระบบ' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('login_invalidEmail_blocksSubmitClientSide', async () => {
    const login = vi.fn();
    authStore.setState({ login });
    const user = userEvent.setup();
    renderLogin();
    await user.type(screen.getByLabelText(/อีเมล/), 'not-an-email');
    await user.type(screen.getByLabelText(/รหัสผ่าน/), 'x');
    await user.click(screen.getByRole('button', { name: 'เข้าสู่ระบบ' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(login).not.toHaveBeenCalled();
  });

  it('emailFromTheSignupPage_isFilledIn', () => {
    rememberLogin('owner', 'owner@shop.test');
    renderLogin();
    expect((screen.getByLabelText(/อีเมล/) as HTMLInputElement).value).toBe('owner@shop.test');
  });
});
