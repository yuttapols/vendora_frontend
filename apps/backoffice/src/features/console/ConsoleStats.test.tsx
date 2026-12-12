import { ApiError } from '@vendora/api-client';
import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderRoute } from '../../test/render';
import * as consoleApi from './api';
import { ConsoleDashboard } from './ConsoleDashboard';
import { SystemPage } from './SystemPage';

vi.mock('./api', async (orig) => ({
  ...(await orig<typeof import('./api')>()),
  getDashboard: vi.fn(),
  listCompanies: vi.fn(),
  getSystem: vi.fn(),
}));

describe('console figures', () => {
  it('dashboard_showsZeroForAbsentStatuses', async () => {
    // the backend leaves out a status that has no shops
    vi.mocked(consoleApi.getDashboard).mockResolvedValue({
      byStatus: { ACTIVE: 128, PENDING_VERIFICATION: 2 },
      byShopType: { RETAIL_QUEUE: 74 },
      newLast7Days: 9,
      todaySalesSatang: 41288000,
      outboxDead: 2,
    });
    vi.mocked(consoleApi.listCompanies).mockResolvedValue({
      items: [1, 2, 3, 4, 5, 6].map((id) => ({
        id,
        name: `ร้านที่ ${id}`,
        slug: `shop-${id}`,
        status: 'ACTIVE',
      })),
    });
    renderRoute(<ConsoleDashboard />);
    const suspended = await screen.findByRole('link', { name: /^ระงับ/ });
    expect(suspended.textContent).toContain('0');
    expect(suspended.getAttribute('href')).toBe('/console/shops?status=SUSPENDED');
    expect(screen.getByText('130')).toBeTruthy(); // all shops
    expect(screen.getByText('128')).toBeTruthy();
    expect(screen.getByText('฿412,880.00')).toBeTruthy();
    // what needs a person leads to the page where it is handled
    expect(screen.getByRole('link', { name: /อีเมลที่ส่งไม่ออก/ }).textContent).toContain('2');
    expect(screen.getByRole('link', { name: /ร้านที่ยังไม่ยืนยันอีเมล/ }).getAttribute('href')).toBe(
      '/console/shops?status=PENDING_VERIFICATION',
    );
    // newest five, each opens its shop
    const latest = await screen.findByRole('table', { name: 'ร้านที่สมัครล่าสุด' });
    expect(within(latest).getAllByRole('row')).toHaveLength(6); // header + 5
    expect(within(latest).getByRole('link', { name: 'ร้านที่ 1' }).getAttribute('href')).toBe(
      '/console/shops/1',
    );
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
    expect(screen.getByText('ส่งไม่ออก').parentElement?.textContent).toContain('2');
    // a status with nothing in it is shown as 0, not left out
    expect(screen.getByText('รอส่งซ้ำ').parentElement?.textContent).toContain('0');
  });

  it('system_refreshFails_saysTheFiguresAreOld', async () => {
    vi.mocked(consoleApi.getSystem).mockResolvedValueOnce({ dbStatus: 'UP', redisStatus: 'UP' });
    renderRoute(<SystemPage />);
    expect(await screen.findAllByText('ปกติ')).toHaveLength(2);
    expect(screen.queryByRole('alert')).toBeNull();
    vi.mocked(consoleApi.getSystem).mockRejectedValue(new ApiError(503, '503', 'ระบบไม่ว่าง', null));
    fireEvent.click(screen.getByRole('button', { name: 'รีเฟรช' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('ระบบไม่ว่าง');
    expect(alert.textContent).toContain('ที่เห็นอยู่เป็นข้อมูลเมื่อ');
  });
});
