import { ApiError } from '@vendora/api-client';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Toasts } from '../../app/Toasts';
import * as authApi from './api';
import { VerifyEmailPage } from './VerifyEmailPage';

vi.mock('./api', () => ({ verifyEmail: vi.fn(), resendVerification: vi.fn(), onboardingStatus: vi.fn() }));

describe('VerifyEmailPage', () => {
  beforeEach(() => history.replaceState(null, '', '/admin/verify-email?token=abc123'));

  it('verify_invalidToken_showsExpiredLinkState', async () => {
    vi.mocked(authApi.verifyEmail).mockRejectedValue(new ApiError(400, 'ER-001-007', 'ลิงก์หมดอายุ', null));
    render(
      <MemoryRouter>
        <VerifyEmailPage />
        <Toasts />
      </MemoryRouter>,
    );
    expect(await screen.findByTestId('link-expired')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'ส่งลิงก์ยืนยันใหม่' })).toBeTruthy();
    expect(authApi.verifyEmail).toHaveBeenCalledTimes(1);
    expect(authApi.verifyEmail).toHaveBeenCalledWith('abc123');
    // the one-time token is removed from the address bar
    expect(location.search).not.toContain('token');
  });

  it('verify_missingToken_showsExpiredWithoutCallingApi', async () => {
    history.replaceState(null, '', '/admin/verify-email');
    vi.mocked(authApi.verifyEmail).mockClear();
    render(
      <MemoryRouter>
        <VerifyEmailPage />
        <Toasts />
      </MemoryRouter>,
    );
    expect(await screen.findByTestId('link-expired')).toBeTruthy();
    expect(authApi.verifyEmail).not.toHaveBeenCalled();
  });

  it('resend_notReached_saysSoInsteadOfConfirming', async () => {
    history.replaceState(null, '', '/admin/verify-email');
    vi.mocked(authApi.resendVerification).mockRejectedValueOnce(
      new ApiError(429, 'ER-000-007', 'ช้าลงหน่อย', null),
    );
    render(
      <MemoryRouter>
        <VerifyEmailPage />
        <Toasts />
      </MemoryRouter>,
    );
    await userEvent.type(await screen.findByLabelText(/อีเมล/), 'owner@shop.test');
    await userEvent.click(screen.getByRole('button', { name: 'ส่งลิงก์ยืนยันใหม่' }));
    expect(await screen.findByText('ช้าลงหน่อย')).toBeTruthy();
  });
});
