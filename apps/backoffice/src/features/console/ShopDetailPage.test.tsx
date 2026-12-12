import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Toaster } from '@vendora/ui';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authStore } from '../../lib/auth-store';
import { meFixture } from '../../test/fixtures';
import { renderRoute } from '../../test/render';
import * as consoleApi from './api';
import { AuditLogPage } from './AuditLogPage';
import { ShopDetailPage } from './ShopDetailPage';

vi.mock('./api', async (orig) => ({
  ...(await orig<typeof import('./api')>()),
  getCompany: vi.fn(),
  suspendCompany: vi.fn(),
  activateCompany: vi.fn(),
  resetOwnerPassword: vi.fn(),
  listAuditLogs: vi.fn(),
}));

function detail(status: string, suspendedReason?: string) {
  return {
    company: {
      id: 7,
      slug: 'vendora-coffee',
      name: 'Vendora Coffee',
      shopType: 'RETAIL_QUEUE',
      status,
      suspendedReason,
      published: true,
      defaultLocale: 'th',
      createdAt: '2026-11-20T03:00:00Z',
    },
    staff: [
      { id: 1, email: 'owner@coffee.test', fullName: 'บี', role: 'ADMIN_COMPANY', status: 'ACTIVE' },
      { id: 2, email: 'fah@coffee.test', fullName: 'ฟ้า', role: 'EMPLOYEE', status: 'INVITED' },
    ],
    sales30dSatang: 31842000,
  };
}

function renderPage() {
  return renderRoute(
    <>
      <ShopDetailPage />
      <Toaster />
    </>,
    { path: '/console/shops/:id', at: '/console/shops/7' },
  );
}

describe('ShopDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authStore.setState({ status: 'authenticated', accessToken: 't', me: meFixture('SUPER_ADMIN') });
    vi.mocked(consoleApi.getCompany).mockResolvedValue(detail('ACTIVE'));
    vi.mocked(consoleApi.listAuditLogs).mockResolvedValue({ items: [] });
  });

  it('suspend_requiresReason_thenShowsSuspendedBadge', async () => {
    const user = userEvent.setup();
    vi.mocked(consoleApi.suspendCompany).mockImplementation(async () => {
      vi.mocked(consoleApi.getCompany).mockResolvedValue(detail('SUSPENDED', 'ค้างชำระ'));
    });
    renderPage();
    expect(await screen.findByText('฿318,420.00')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'ระงับร้าน' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'ยืนยันระงับ' }));
    expect(await within(dialog).findByText('validation.required')).toBeTruthy();
    expect(consoleApi.suspendCompany).not.toHaveBeenCalled();

    await user.type(within(dialog).getByLabelText('เหตุผล'), '  ค้างชำระ ');
    await user.click(within(dialog).getByRole('button', { name: 'ยืนยันระงับ' }));
    await waitFor(() => expect(consoleApi.suspendCompany).toHaveBeenCalledWith(7, 'ค้างชำระ'));
    const header = await screen.findByRole('banner');
    expect(await within(header).findByText('ระงับ')).toBeTruthy();
    expect(screen.getByText('ค้างชำระ')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'เปิดใช้งานร้าน' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'ระงับร้าน' })).toBeNull();
  });

  it('ownerReset_showsConfirmationToast', async () => {
    const user = userEvent.setup();
    vi.mocked(consoleApi.resetOwnerPassword).mockResolvedValue();
    renderPage();
    await user.click(await screen.findByRole('button', { name: 'Reset รหัสเจ้าของ' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(within(dialog).getByText(/owner@coffee\.test/)).toBeTruthy();
    await user.click(within(dialog).getByRole('button', { name: 'ส่งอีเมล' }));
    expect(await screen.findByText('success.email.sent')).toBeTruthy();
    expect(consoleApi.resetOwnerPassword).toHaveBeenCalledWith(7);
  });

  it('auditPage_afterShopDetail_doesNotShareItsCache', async () => {
    renderRoute(
      <>
        <ShopDetailPage />
        <AuditLogPage />
      </>,
      { path: '/console/shops/:id', at: '/console/shops/7?companyId=7' },
    );
    expect(await screen.findByText('฿318,420.00')).toBeTruthy();
    expect(await screen.findByRole('table', { name: 'รายการ audit log' })).toBeTruthy();
    // one page each; a shared key would fetch once and hand one page the other's shape
    expect(consoleApi.listAuditLogs).toHaveBeenCalledTimes(2);
  });

  it('invitedOwner_isShownButCannotBeReset', async () => {
    const d = detail('ACTIVE');
    vi.mocked(consoleApi.getCompany).mockResolvedValue({
      ...d,
      staff: [{ id: 1, email: 'new@coffee.test', fullName: 'บี', role: 'ADMIN_COMPANY', status: 'INVITED' }],
    });
    renderPage();
    expect(await screen.findByText('บี · new@coffee.test')).toBeTruthy();
    const reset = screen.getByRole('button', { name: 'Reset รหัสเจ้าของ' }) as HTMLButtonElement;
    expect(reset.disabled).toBe(true);
  });
});
