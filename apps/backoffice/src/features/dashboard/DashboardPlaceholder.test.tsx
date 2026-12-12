import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { authStore } from '../../lib/auth-store';
import { meFixture } from '../../test/fixtures';
import { renderRoute } from '../../test/render';
import { DashboardPlaceholder } from './DashboardPlaceholder';

const links = () => screen.getAllByRole('link').map((a) => a.getAttribute('href'));

describe('DashboardPlaceholder', () => {
  it('admin_getsTheSettingsStaffAndShopLink', () => {
    const me = meFixture('ADMIN_COMPANY');
    authStore.setState({ status: 'authenticated', accessToken: 't', me });
    renderRoute(<DashboardPlaceholder />);
    expect(links()).toEqual([
      '/staff',
      '/settings/profile',
      '/settings/hours',
      '/settings/payment',
      '/settings/theme',
      `/s/${me.company?.slug}`,
    ]);
  });

  it('employee_getsOnlyTheShopLink', () => {
    const me = meFixture('EMPLOYEE');
    authStore.setState({ status: 'authenticated', accessToken: 't', me });
    renderRoute(<DashboardPlaceholder />);
    expect(links()).toEqual([`/s/${me.company?.slug}`]);
  });
});
