import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderRoute } from '../../test/render';
import * as consoleApi from './api';
import { ConsoleDashboard } from './ConsoleDashboard';
import { SystemPage } from './SystemPage';

vi.mock('./api', async (orig) => ({
  ...(await orig<typeof import('./api')>()),
  getDashboard: vi.fn(),
  getSystem: vi.fn(),
}));

describe('console figures', () => {
  it('dashboard_showsZeroForAbsentStatuses', async () => {
    // the backend leaves out a status that has no shops
    vi.mocked(consoleApi.getDashboard).mockResolvedValue({
      byStatus: { ACTIVE: 128 },
      byShopType: { RETAIL_QUEUE: 74 },
      newLast7Days: 9,
      todaySalesSatang: 41288000,
      outboxDead: 2,
    });
    renderRoute(<ConsoleDashboard />);
    const suspended = await screen.findByRole('link', { name: /ระงับ/ });
    expect(suspended.textContent).toContain('0');
    expect(suspended.getAttribute('href')).toBe('/console/shops?status=SUSPENDED');
    expect(screen.getByText('128')).toBeTruthy();
    expect(screen.getByText('฿412,880.00')).toBeTruthy();
  });

  it('system_showsProblemWhenDown', async () => {
    vi.mocked(consoleApi.getSystem).mockResolvedValue({
      dbStatus: 'UP',
      redisStatus: 'DOWN',
      dbSizeBytes: 10 * 1024 * 1024,
      outboxByStatus: { DEAD: 2 },
      sseConnections: 0,
    });
    renderRoute(<SystemPage />);
    expect(await screen.findByText('ปกติ')).toBeTruthy();
    expect(screen.getByText('มีปัญหา')).toBeTruthy();
    expect(screen.getByText('10 MB')).toBeTruthy();
    expect(screen.getByText('ส่งไม่ออก')).toBeTruthy();
  });
});
