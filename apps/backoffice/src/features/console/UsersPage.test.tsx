import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '@vendora/api-client';
import { Toaster } from '@vendora/ui';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authStore } from '../../lib/auth-store';
import { meFixture } from '../../test/fixtures';
import { renderRoute } from '../../test/render';
import * as consoleApi from './api';
import { UsersPage } from './UsersPage';

vi.mock('./api', async (orig) => ({
  ...(await orig<typeof import('./api')>()),
  listAdmins: vi.fn(),
  createAdmin: vi.fn(),
  setAdminStatus: vi.fn(),
}));

describe('UsersPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authStore.setState({ status: 'authenticated', accessToken: 't', me: meFixture('SUPER_ADMIN') });
    vi.mocked(consoleApi.listAdmins).mockResolvedValue([
      { id: 1, email: 'me@vendora.test', fullName: 'Me', role: 'SUPER_ADMIN', status: 'ACTIVE' },
      { id: 2, email: 'two@vendora.test', fullName: 'Two', role: 'SUPER_ADMIN', status: 'ACTIVE' },
    ]);
    renderRoute(
      <>
        <UsersPage />
        <Toaster />
      </>,
    );
  });

  it('ownRow_cannotBeDisabled_othersAskFirst', async () => {
    const user = userEvent.setup();
    vi.mocked(consoleApi.setAdminStatus).mockResolvedValue(undefined);
    const mine = (await screen.findByText('me@vendora.test')).closest('tr') as HTMLElement;
    expect(within(mine).queryByRole('button')).toBeNull();
    const other = screen.getByText('two@vendora.test').closest('tr') as HTMLElement;
    await user.click(within(other).getByRole('button', { name: 'ระงับการใช้งาน' }));
    expect(consoleApi.setAdminStatus).not.toHaveBeenCalled();
    await user.click(await screen.findByRole('button', { name: 'ยืนยันระงับ' }));
    await waitFor(() => expect(consoleApi.setAdminStatus).toHaveBeenCalledWith(2, 'DISABLED'));
  });

  it('invite_emailTaken_showsFieldError', async () => {
    const user = userEvent.setup();
    vi.mocked(consoleApi.createAdmin).mockRejectedValue(
      new ApiError(409, 'ER-001-010', 'อีเมลนี้ถูกใช้แล้ว', null),
    );
    await user.click(await screen.findByRole('button', { name: 'เพิ่มผู้ดูแล' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('ชื่อ-นามสกุล'), 'Two');
    await user.type(within(dialog).getByLabelText('อีเมล'), 'two@vendora.test');
    await user.click(within(dialog).getByRole('button', { name: 'ส่งคำเชิญ' }));
    expect(await within(dialog).findByText('อีเมลนี้ถูกใช้แล้ว')).toBeTruthy();
  });
});
