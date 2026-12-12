import { ApiError } from '@vendora/api-client';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import * as authApi from './api';
import { ForgotPasswordPage } from './ForgotPasswordPage';

vi.mock('./api', () => ({ forgotPassword: vi.fn() }));

async function submit(email: string) {
  const user = userEvent.setup();
  const view = render(
    <MemoryRouter>
      <ForgotPasswordPage />
    </MemoryRouter>,
  );
  await user.type(screen.getByLabelText(/อีเมล/), email);
  await user.click(screen.getByRole('button', { name: 'ส่งลิงก์ตั้งรหัสผ่านใหม่' }));
  const text = (await screen.findByTestId('forgot-confirmation')).textContent;
  view.unmount();
  return text;
}

describe('ForgotPasswordPage', () => {
  it('forgot_alwaysShowsSameConfirmation', async () => {
    vi.mocked(authApi.forgotPassword).mockResolvedValueOnce(undefined);
    const known = await submit('owner@shop.test');
    vi.mocked(authApi.forgotPassword).mockRejectedValueOnce(new ApiError(429, 'ER-000-007', 'ช้าลง', null));
    const limited = await submit('nobody@shop.test');
    expect(known).toBeTruthy();
    expect(limited).toBe(known);
  });
});
