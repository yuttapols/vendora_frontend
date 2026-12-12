import { ApiError, rememberLogin } from '@vendora/api-client';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { Toasts } from '../../app/Toasts';
import * as authApi from './api';
import { ForgotPasswordPage } from './ForgotPasswordPage';

vi.mock('./api', () => ({ forgotPassword: vi.fn() }));

async function submit(email: string) {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <ForgotPasswordPage />
      <Toasts />
    </MemoryRouter>,
  );
  await user.type(screen.getByLabelText(/อีเมล/), email);
  await user.click(screen.getByRole('button', { name: 'ส่งลิงก์ตั้งรหัสผ่านใหม่' }));
}

describe('ForgotPasswordPage', () => {
  it('forgot_accepted_confirmsWithoutSayingWhetherTheAccountExists', async () => {
    vi.mocked(authApi.forgotPassword).mockResolvedValueOnce(undefined);
    await submit('owner@shop.test');
    expect(await screen.findByTestId('forgot-confirmation')).toBeTruthy();
  });

  it('forgot_refused_looksTheSameAsAccepted', async () => {
    vi.mocked(authApi.forgotPassword).mockRejectedValueOnce(new ApiError(404, '404', 'ไม่พบบัญชี', null));
    await submit('nobody@shop.test');
    expect(await screen.findByTestId('forgot-confirmation')).toBeTruthy();
    expect(screen.queryByText('ไม่พบบัญชี')).toBeNull();
  });

  it.each([
    ['rateLimited', new ApiError(429, 'ER-000-007', 'ช้าลงหน่อย', null), 'ช้าลงหน่อย'],
    ['offline', new TypeError('offline'), /เชื่อมต่อระบบไม่ได้/],
  ])('forgot_%s_saysNothingWasSent', async (_name, error, text) => {
    vi.mocked(authApi.forgotPassword).mockRejectedValueOnce(error);
    await submit('owner@shop.test');
    expect(await screen.findByText(text)).toBeTruthy();
    expect(screen.queryByTestId('forgot-confirmation')).toBeNull();
  });

  it('emailFromTheSignupPage_isFilledIn', () => {
    rememberLogin('owner', 'owner@shop.test');
    render(
      <MemoryRouter>
        <ForgotPasswordPage />
        <Toasts />
      </MemoryRouter>,
    );
    expect((screen.getByLabelText(/อีเมล/) as HTMLInputElement).value).toBe('owner@shop.test');
  });
});
