import { ApiError } from '@vendora/api-client';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authStore } from '../../lib/auth-store';
import { meFixture } from '../../test/fixtures';
import { renderRoute } from '../../test/render';
import * as staffApi from './api';
import { StaffPage } from './StaffPage';

vi.mock('./api', () => ({
  listStaff: vi.fn(),
  inviteStaff: vi.fn(),
  patchStaff: vi.fn(),
  resendInvite: vi.fn(),
}));

const STAFF = [
  {
    id: 1,
    email: 'owner@shop.test',
    fullName: 'เจ้าของร้าน',
    role: 'ADMIN_COMPANY',
    status: 'ACTIVE',
    lastLoginAt: '2026-12-12T03:00:00Z',
  },
  { id: 2, email: 'admin2@shop.test', fullName: 'ผู้จัดการ', role: 'ADMIN_COMPANY', status: 'ACTIVE' },
  { id: 3, email: 'new@shop.test', fullName: 'พนักงานใหม่', role: 'EMPLOYEE', status: 'INVITED' },
];

function setWidth(wide: boolean) {
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({
        matches: wide,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  );
}

function renderPage() {
  return renderRoute(
    <>
      <StaffPage />
    </>,
  );
}

describe('StaffPage', () => {
  beforeEach(() => {
    authStore.setState({ status: 'authenticated', accessToken: 't', me: meFixture('ADMIN_COMPANY') });
    vi.mocked(staffApi.listStaff).mockResolvedValue(STAFF);
    setWidth(true);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('list_rendersCardsOnMobileWidth', async () => {
    setWidth(false);
    renderPage();
    const list = await screen.findByRole('list', { name: 'รายชื่อพนักงาน' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('list_rendersTableOnWideScreens', async () => {
    renderPage();
    const table = await screen.findByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(4); // header + 3
  });

  it('invite_emailTaken_showsFieldError', async () => {
    vi.mocked(staffApi.inviteStaff).mockRejectedValue(
      new ApiError(409, 'ER-001-010', 'อีเมลนี้มีบัญชีอยู่แล้ว', null),
    );
    const user = userEvent.setup();
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'เชิญพนักงาน' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('ชื่อ-นามสกุล'), 'สมชาย ใจดี');
    await user.type(within(dialog).getByLabelText('อีเมล'), 'owner@shop.test');
    await user.click(within(dialog).getByRole('button', { name: 'ส่งคำเชิญ' }));
    expect(await within(dialog).findByText('อีเมลนี้มีบัญชีอยู่แล้ว')).toBeTruthy();
    expect(staffApi.inviteStaff).toHaveBeenCalledWith({
      email: 'owner@shop.test',
      fullName: 'สมชาย ใจดี',
      role: 'EMPLOYEE',
    });
  });

  it('disableLastAdmin_showsServerMessage', async () => {
    vi.mocked(staffApi.patchStaff).mockRejectedValue(
      new ApiError(409, 'ER-001-012', 'ร้านต้องมีผู้ดูแลที่ใช้งานอยู่อย่างน้อย 1 คน', null),
    );
    renderPage();
    const row = (await screen.findByText('ผู้จัดการ')).closest('tr') as HTMLElement;
    fireEvent.click(within(row).getByRole('button', { name: 'ระงับการใช้งาน' }));
    fireEvent.click(await screen.findByRole('button', { name: 'ยืนยันระงับ' }));
    expect(await screen.findByText('ร้านต้องมีผู้ดูแลที่ใช้งานอยู่อย่างน้อย 1 คน')).toBeTruthy();
    expect(staffApi.patchStaff).toHaveBeenCalledWith(2, { status: 'DISABLED' });
  });

  it('roleChange_running_blocksDisableOfTheSamePersonOnly', async () => {
    let finish = () => {};
    vi.mocked(staffApi.patchStaff).mockReturnValue(new Promise<void>((r) => (finish = () => r())) as never);
    renderPage();
    const row = (await screen.findByText('ผู้จัดการ')).closest('tr') as HTMLElement;
    const other = screen.getByText('พนักงานใหม่').closest('tr') as HTMLElement;
    const off = (r: HTMLElement) =>
      (within(r).getByRole('button', { name: 'ระงับการใช้งาน' }) as HTMLButtonElement).disabled;
    fireEvent.change(within(row).getByRole('combobox'), { target: { value: 'EMPLOYEE' } });
    await waitFor(() => expect(off(row)).toBe(true));
    expect(off(other)).toBe(false);
    finish();
    await waitFor(() => expect(off(row)).toBe(false));
  });

  it('resendOnlyForInvited', async () => {
    renderPage();
    const invited = (await screen.findByText('พนักงานใหม่')).closest('tr') as HTMLElement;
    const active = screen.getByText('ผู้จัดการ').closest('tr') as HTMLElement;
    expect(within(invited).getByRole('button', { name: 'ส่งคำเชิญอีกครั้ง' })).toBeTruthy();
    expect(within(active).queryByRole('button', { name: 'ส่งคำเชิญอีกครั้ง' })).toBeNull();
  });

  it('ownRow_hasNoActions', async () => {
    renderPage();
    const own = (await screen.findByText('เจ้าของร้าน')).closest('tr') as HTMLElement;
    await waitFor(() => expect(within(own).queryByRole('button')).toBeNull());
  });

  it('staff_cannotLoad_offersRetry', async () => {
    vi.mocked(staffApi.listStaff).mockRejectedValueOnce(new ApiError(503, '503', 'ระบบไม่ว่าง', null));
    renderPage();
    expect(await screen.findByText('ระบบไม่ว่าง')).toBeTruthy();
    vi.mocked(staffApi.listStaff).mockResolvedValue(STAFF as never);
    fireEvent.click(screen.getByRole('button', { name: 'ลองอีกครั้ง' }));
    expect(await screen.findByText('พนักงานใหม่')).toBeTruthy();
  });

  it('staff_disable_asksFirst', async () => {
    vi.mocked(staffApi.listStaff).mockResolvedValue(STAFF as never);
    vi.mocked(staffApi.patchStaff).mockClear();
    renderPage();
    fireEvent.click((await screen.findAllByRole('button', { name: 'ระงับการใช้งาน' }))[0]!);
    const ask = await screen.findByRole('alertdialog');
    expect(ask.textContent).toContain('ผู้จัดการ');
    expect(staffApi.patchStaff).not.toHaveBeenCalled();
    fireEvent.click(within(ask).getAllByRole('button').at(-1)!);
    await waitFor(() => expect(staffApi.patchStaff).toHaveBeenCalledWith(2, { status: 'DISABLED' }));
  });
});
