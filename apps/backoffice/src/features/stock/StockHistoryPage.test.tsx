import type { StockMovement } from '@vendora/api-client';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authStore } from '../../lib/auth-store';
import i18n from '../../lib/i18n';
import { meFixture, stubWidth } from '../../test/fixtures';
import { renderRoute } from '../../test/render';
import * as api from './api';
import { StockHistoryPage } from './StockHistoryPage';

vi.mock('./api', () => ({
  stockKeys: { movements: (q: unknown) => ['stock', 'movements', q] },
  listMovements: vi.fn(),
}));

const mv = (id: number, over: Partial<StockMovement> = {}): StockMovement => ({
  id,
  productId: 5,
  productName: 'ครัวซองต์',
  qtyChange: 10,
  qtyAfter: 12,
  reason: 'RESTOCK',
  note: null,
  orderId: null,
  createdBy: { id: 1, fullName: 'สมศรี' },
  createdAt: '2026-12-13T03:00:00Z',
  ...over,
});

describe('StockHistoryPage', () => {
  beforeEach(() => {
    authStore.setState({ status: 'authenticated', accessToken: 't', me: meFixture('EMPLOYEE', ['STOCK']) });
    stubWidth(true, vi.stubGlobal);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    void i18n.changeLanguage('th');
  });

  it('loadMore_followsTheCursor_andTheFilterComesFromTheUrl', async () => {
    vi.mocked(api.listMovements)
      .mockResolvedValueOnce({
        items: [mv(2), mv(1, { qtyChange: -3, reason: 'ADJUST', note: 'แตก', createdBy: null })],
        nextCursor: 'c1',
      })
      .mockResolvedValueOnce({ items: [mv(0)], nextCursor: null });
    const user = userEvent.setup();
    renderRoute(<StockHistoryPage />, {
      path: '/stock/history',
      at: '/stock/history?productId=5&reason=BOGUS',
    });
    expect(await screen.findByText('-3')).toBeTruthy();
    expect(screen.getByText('ระบบ')).toBeTruthy();
    expect(api.listMovements).toHaveBeenCalledWith({ productId: 5 });
    expect(screen.getByText('ความเคลื่อนไหวของ ครัวซองต์')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'โหลดเพิ่ม' }));
    await waitFor(() => expect(api.listMovements).toHaveBeenLastCalledWith({ productId: 5, cursor: 'c1' }));
    expect(await screen.findByText('แสดงครบแล้ว')).toBeTruthy();
  });

  it('filter_reasonAndDates', async () => {
    vi.mocked(api.listMovements).mockResolvedValue({ items: [], nextCursor: null });
    const user = userEvent.setup();
    renderRoute(<StockHistoryPage />, { path: '/stock/history' });
    await screen.findByText('ยังไม่มีความเคลื่อนไหว');
    await user.selectOptions(screen.getByLabelText('เหตุผล'), 'ADJUST');
    await user.type(screen.getByLabelText('ตั้งแต่วันที่'), '2026-12-01');
    await user.click(screen.getByRole('button', { name: 'กรอง' }));
    await waitFor(() =>
      expect(api.listMovements).toHaveBeenLastCalledWith({ reason: 'ADJUST', from: '2026-12-01' }),
    );
  });

  it('english', async () => {
    await i18n.changeLanguage('en');
    vi.mocked(api.listMovements).mockResolvedValue({ items: [mv(1)], nextCursor: null });
    renderRoute(<StockHistoryPage />, { path: '/stock/history' });
    expect(await screen.findByText('+10')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Filter' })).toBeTruthy();
    expect(screen.getAllByText('Restock')).toHaveLength(2); // the filter option and the row
  });
});
