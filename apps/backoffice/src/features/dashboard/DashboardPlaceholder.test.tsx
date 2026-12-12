import { ApiError } from '@vendora/api-client';
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authStore } from '../../lib/auth-store';
import { meFixture } from '../../test/fixtures';
import { renderRoute } from '../../test/render';
import * as settingsApi from '../settings/api';
import { DashboardPlaceholder } from './DashboardPlaceholder';

vi.mock('../settings/api', async (orig) => ({
  ...(await orig<typeof import('../settings/api')>()),
  getPublicShop: vi.fn(),
}));

const links = () => screen.queryAllByRole('link').map((a) => a.getAttribute('href'));
const SETTINGS = [
  '/staff',
  '/settings/profile',
  '/settings/hours',
  '/settings/payment',
  '/settings/theme',
  '/settings/qr',
];

function renderAs(role: 'ADMIN_COMPANY' | 'EMPLOYEE') {
  authStore.setState({ status: 'authenticated', accessToken: 't', me: meFixture(role) });
  renderRoute(<DashboardPlaceholder />);
}

describe('DashboardPlaceholder', () => {
  beforeEach(() => {
    vi.mocked(settingsApi.getPublicShop).mockResolvedValue({ slug: 'baan-somtum', name: 'บ้านส้มตำ' });
  });

  it('admin_getsTheSettingsStaffAndShopLink', async () => {
    renderAs('ADMIN_COMPANY');
    expect(await screen.findByText('ลิงก์หน้าร้านของคุณ')).toBeTruthy();
    expect(links()).toEqual([...SETTINGS, '/s/baan-somtum']);
  });

  it('employee_getsOnlyTheShopLink', async () => {
    renderAs('EMPLOYEE');
    expect(await screen.findByText('ลิงก์หน้าร้านของคุณ')).toBeTruthy();
    expect(links()).toEqual(['/s/baan-somtum']);
  });

  describe('shop not open yet', () => {
    beforeEach(() => {
      vi.mocked(settingsApi.getPublicShop).mockRejectedValue(
        new ApiError(404, 'ER-002-005', 'ไม่พบร้านค้า', null),
      );
    });

    it('admin_isSentToFinishSetup_notToTheShop', async () => {
      renderAs('ADMIN_COMPANY');
      expect(await screen.findByText('ร้านยังไม่เปิดให้ลูกค้าเข้า')).toBeTruthy();
      expect(links()).toEqual([...SETTINGS, '/onboarding']);
    });

    it('employee_isToldWhoCanOpenIt_withoutALink', async () => {
      renderAs('EMPLOYEE');
      expect(await screen.findByText(/ผู้ดูแลร้านต้องกดเปิดร้านก่อน/)).toBeTruthy();
      expect(links()).toEqual([]);
    });
  });
});
