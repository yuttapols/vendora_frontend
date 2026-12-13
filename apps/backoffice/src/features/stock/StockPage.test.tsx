import { ApiError } from '@vendora/api-client';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authApi } from '../../lib/api';
import { authStore } from '../../lib/auth-store';
import { meFixture, stubWidth } from '../../test/fixtures';
import { renderRoute } from '../../test/render';
import * as api from './api';
import { StockPage } from './StockPage';

vi.mock('./api', () => ({
  STOCK_PAGE_SIZE: 20,
  stockKeys: { all: ['stock'], list: (q: unknown) => ['stock', 'list', q], lowCount: ['stock', 'low-count'] },
  listStock: vi.fn(),
  countLowStock: vi.fn(),
  adjustStock: vi.fn(),
}));

const ROWS = [
  {
    productId: 5,
    name: 'ครัวซองต์',
    categoryId: 1,
    available: true,
    stockQty: 2,
    lowStockThreshold: 5,
    lowStock: true,
    soldOut: false,
  },
  {
    productId: 6,
    name: 'บราวนี่',
    categoryId: 1,
    available: true,
    stockQty: 0,
    lowStockThreshold: 5,
    lowStock: true,
    soldOut: true,
  },
  {
    productId: 7,
    name: 'มัฟฟิน',
    categoryId: 1,
    available: true,
    stockQty: 40,
    lowStockThreshold: 5,
    lowStock: false,
    soldOut: false,
  },
];

function signIn(role: 'ADMIN_COMPANY' | 'EMPLOYEE', permissions: string[] = []) {
  authStore.setState({
    status: 'authenticated',
    accessToken: 't',
    me: { ...meFixture(role, ['STOCK']), permissions },
  });
}
const row = async (name: string) => (await screen.findByText(name)).closest('tr') as HTMLElement;

async function openAdjust(name: string) {
  const user = userEvent.setup();
  renderRoute(<StockPage />, { path: '/stock' });
  await user.click(within(await row(name)).getByRole('button', { name: `เติมหรือปรับสต็อก ${name}` }));
  return { user, dialog: await screen.findByRole('dialog') };
}

describe('StockPage', () => {
  beforeEach(() => {
    signIn('ADMIN_COMPANY', ['ADJUST_STOCK']);
    vi.mocked(api.listStock).mockResolvedValue({ items: ROWS, page: 0, size: 20, totalItems: 3 });
    vi.mocked(api.countLowStock).mockResolvedValue(2);
    stubWidth(true, vi.stubGlobal);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('levels_andLowCount', async () => {
    const user = userEvent.setup();
    renderRoute(<StockPage />, { path: '/stock' });
    expect(within(await row('บราวนี่')).getByText('หมด')).toBeTruthy();
    expect(within(await row('ครัวซองต์')).getByText('ใกล้หมด')).toBeTruthy();
    expect(within(await row('มัฟฟิน')).getByText('ปกติ')).toBeTruthy();
    expect(screen.getByText('สินค้าใกล้หมด 2 รายการ')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'ดูเฉพาะรายการใกล้หมด' }));
    await waitFor(() => expect(api.listStock).toHaveBeenLastCalledWith({ lowOnly: true, page: 0 }));
  });

  it('employeeWithoutPermission_seesNoAdjustButton', async () => {
    signIn('EMPLOYEE');
    renderRoute(<StockPage />, { path: '/stock' });
    await row('มัฟฟิน');
    expect(screen.queryByRole('button', { name: /เติมหรือปรับสต็อก/ })).toBeNull();
    expect(screen.getByText(/คุณดูสต็อกได้อย่างเดียว/)).toBeTruthy();
  });

  it('employeeWithPermission_canAdjust', async () => {
    signIn('EMPLOYEE', ['ADJUST_STOCK']);
    renderRoute(<StockPage />, { path: '/stock' });
    expect(await screen.findByRole('button', { name: 'เติมหรือปรับสต็อก มัฟฟิน' })).toBeTruthy();
  });

  it('restock_sendsAPositiveNumber', async () => {
    vi.mocked(api.adjustStock).mockResolvedValue({
      productId: 7,
      stockQty: 52,
      lowStock: false,
      soldOut: false,
      movementId: 1,
    });
    const { user, dialog } = await openAdjust('มัฟฟิน');
    await user.type(within(dialog).getByLabelText('จำนวน'), '12');
    expect(within(dialog).getByText('ตอนนี้ 40 หลังบันทึก 52')).toBeTruthy();
    await user.click(within(dialog).getByRole('button', { name: 'บันทึก' }));
    await waitFor(() =>
      expect(api.adjustStock).toHaveBeenCalledWith(7, { type: 'RESTOCK', quantity: 12, note: null }),
    );
  });

  it('adjust_needsAReason_andTakesAwayWithMinus_BR_S6', async () => {
    vi.mocked(api.adjustStock).mockResolvedValue({
      productId: 7,
      stockQty: 37,
      lowStock: false,
      soldOut: false,
      movementId: 2,
    });
    const { user, dialog } = await openAdjust('มัฟฟิน');
    await user.click(within(dialog).getByLabelText('ปรับยอด'));
    await user.click(within(dialog).getByLabelText('ลด'));
    await user.type(within(dialog).getByLabelText('จำนวน'), '3');
    await user.click(within(dialog).getByRole('button', { name: 'บันทึก' }));
    expect(api.adjustStock).not.toHaveBeenCalled();
    expect(within(dialog).getByLabelText('เหตุผล').getAttribute('aria-invalid')).toBe('true');
    await user.type(within(dialog).getByLabelText('เหตุผล'), 'ของเสีย');
    await user.click(within(dialog).getByRole('button', { name: 'บันทึก' }));
    await waitFor(() =>
      expect(api.adjustStock).toHaveBeenCalledWith(7, { type: 'ADJUST', quantity: -3, note: 'ของเสีย' }),
    );
  });

  it('outOfRange_showsTheStockNow', async () => {
    vi.mocked(api.adjustStock).mockRejectedValue(
      new ApiError(409, 'ER-003-008', 'ปรับสต็อกไม่ได้ คงเหลือต้องอยู่ระหว่าง 0 ถึง 1,000,000 (ตอนนี้มี 1)', {
        stockQty: 1,
      }),
    );
    const { user, dialog } = await openAdjust('ครัวซองต์');
    await user.click(within(dialog).getByLabelText('ปรับยอด'));
    await user.click(within(dialog).getByLabelText('ลด'));
    await user.type(within(dialog).getByLabelText('จำนวน'), '2');
    await user.type(within(dialog).getByLabelText('เหตุผล'), 'นับใหม่');
    await user.click(within(dialog).getByRole('button', { name: 'บันทึก' }));
    expect(
      await within(dialog).findByText('ปรับสต็อกไม่ได้ คงเหลือต้องอยู่ระหว่าง 0 ถึง 1,000,000 (ตอนนี้มี 1)'),
    ).toBeTruthy();
    expect(within(dialog).queryByText(/คงเหลือตอนนี้/)).toBeNull();
  });

  it('permissionTakenAway_saysSo_andReloadsMe', async () => {
    vi.mocked(api.adjustStock).mockRejectedValue(
      new ApiError(403, 'ER-001-014', 'คุณไม่มีสิทธิ์ทำรายการนี้ กรุณาติดต่อผู้ดูแลร้าน', null),
    );
    const me = vi
      .spyOn(authApi, 'me')
      .mockResolvedValue({ ...meFixture('EMPLOYEE', ['STOCK']), permissions: [] });
    signIn('EMPLOYEE', ['ADJUST_STOCK']);
    const { user, dialog } = await openAdjust('มัฟฟิน');
    await user.type(within(dialog).getByLabelText('จำนวน'), '1');
    await user.click(within(dialog).getByRole('button', { name: 'บันทึก' }));
    expect(await screen.findByText('คุณไม่มีสิทธิ์ทำรายการนี้ กรุณาติดต่อผู้ดูแลร้าน')).toBeTruthy();
    await waitFor(() => expect(me).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByRole('button', { name: /เติมหรือปรับสต็อก/ })).toBeNull());
  });
});
