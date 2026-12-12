import { ApiError } from '@vendora/api-client';
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authStore } from '../../lib/auth-store';
import { meFixture } from '../../test/fixtures';
import { renderRoute } from '../../test/render';
import { BusinessHoursSettings } from './BusinessHoursSettings';
import { PaymentSettings } from './PaymentSettings';
import { ProfileSettings } from './ProfileSettings';
import { ThemeSettings } from './ThemeSettings';

const down = vi.hoisted(() => vi.fn());
vi.mock('./api', () => ({
  getProfile: down,
  getHours: down,
  getPayment: down,
  getTheme: down,
  getLogo: down,
  getPublicShop: down,
  putProfile: vi.fn(),
  putHours: vi.fn(),
  putPayment: vi.fn(),
  putTheme: vi.fn(),
  putOpenState: vi.fn(),
  uploadLogo: vi.fn(),
  slugAvailability: vi.fn(),
}));

describe('settings pages when the server does not answer', () => {
  beforeEach(() => {
    authStore.setState({ status: 'authenticated', accessToken: 't', me: meFixture('ADMIN_COMPANY') });
    down.mockRejectedValue(new ApiError(503, '503', 'ระบบไม่ว่าง', null));
  });

  it.each([
    ['profile', <ProfileSettings key="p" />, 1],
    ['payment', <PaymentSettings key="y" />, 1],
    ['theme', <ThemeSettings key="t" />, 1],
    // the week and the temporary-close card load separately
    ['hours', <BusinessHoursSettings key="h" />, 2],
  ] as const)('%s_offersRetryInsteadOfLoadingForever', async (_name, page, blocks) => {
    renderRoute(page);
    await vi.waitFor(() => expect(screen.getAllByRole('button', { name: 'ลองอีกครั้ง' })).toHaveLength(blocks));
    expect(screen.queryByRole('status')).toBeNull();
  });
});
