import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authStore } from '../../lib/auth-store';
import { meFixture, stubWidth } from '../../test/fixtures';
import { renderRoute } from '../../test/render';
import * as api from './api';
import { ProductsPage } from './ProductsPage';

vi.mock('./api', () => ({
  PRODUCT_PAGE_SIZE: 20,
  catalogKeys: {
    all: ['catalog'],
    categories: ['catalog', 'categories'],
    products: (q: unknown) => ['catalog', 'products', q],
    product: (id: number) => ['catalog', 'product', id],
  },
  listCategories: vi.fn(),
  listProducts: vi.fn(),
  bulkProducts: vi.fn(),
  setAvailability: vi.fn(),
}));

const base = {
  categoryId: 1,
  nameEn: null,
  sku: null,
  imageUrl: null,
  thumbnailUrl: null,
  available: true,
  trackStock: false,
  stockQty: 0,
  lowStockThreshold: 5,
  lowStock: false,
  soldOut: false,
  sortOrder: 0,
  version: 1,
};
const PRODUCTS = [
  { ...base, id: 11, name: 'ลาเต้เย็น', sku: 'LATTE', priceSatang: 6500 },
  { ...base, id: 12, name: 'ครัวซองต์', priceSatang: 5500, trackStock: true, soldOut: true, lowStock: true },
  { ...base, id: 13, name: 'บราวนี่', priceSatang: 4500, trackStock: true, stockQty: 3, lowStock: true },
];

const as = (role: 'ADMIN_COMPANY' | 'EMPLOYEE') =>
  authStore.setState({ status: 'authenticated', accessToken: 't', me: meFixture(role, ['STOCK']) });
const row = async (name: string) => (await screen.findByText(name)).closest('tr') as HTMLElement;

describe('ProductsPage', () => {
  beforeEach(() => {
    as('ADMIN_COMPANY');
    vi.mocked(api.listCategories).mockResolvedValue([
      { id: 1, name: 'กาแฟ', sortOrder: 1, active: true, itemCount: 3 },
      { id: 2, name: 'ขนม', sortOrder: 2, active: true, itemCount: 0 },
    ]);
    vi.mocked(api.listProducts).mockResolvedValue({ items: PRODUCTS, page: 0, size: 20, totalItems: 45 });
    stubWidth(true, vi.stubGlobal);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('list_showsPriceAndTheServerBadges', async () => {
    renderRoute(<ProductsPage />, { path: '/catalog' });
    expect(within(await row('ลาเต้เย็น')).getByText('ไม่นับ')).toBeTruthy();
    expect(within(await row('ครัวซองต์')).getByText('หมด')).toBeTruthy();
    expect(within(await row('บราวนี่')).getByText('ใกล้หมด')).toBeTruthy();
    expect(screen.getByText('หน้า 1 จาก 3')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'เพิ่มสินค้า' }).getAttribute('href')).toBe('/catalog/products/new');
  });

  it('filters_goToTheUrlAndTheApi', async () => {
    const user = userEvent.setup();
    renderRoute(<ProductsPage />, { path: '/catalog', at: '/catalog?page=1' });
    await row('ลาเต้เย็น');
    await user.click(screen.getByRole('checkbox', { name: 'เฉพาะใกล้หมด' }));
    await waitFor(() => expect(api.listProducts).toHaveBeenLastCalledWith({ lowStock: true, page: 0 }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'กรองตามหมวด' }), '2');
    await waitFor(() =>
      expect(api.listProducts).toHaveBeenLastCalledWith({ lowStock: true, categoryId: 2, page: 0 }),
    );
    await user.type(screen.getByRole('searchbox', { name: 'ค้นหาสินค้า' }), '50%{Enter}');
    await waitFor(() =>
      expect(api.listProducts).toHaveBeenLastCalledWith({ q: '50%', lowStock: true, categoryId: 2, page: 0 }),
    );
  });

  it('bulk_deactivateAndMove_sendTheSelectedIds', async () => {
    vi.mocked(api.bulkProducts).mockResolvedValue(2);
    const user = userEvent.setup();
    renderRoute(<ProductsPage />, { path: '/catalog' });
    await user.click(within(await row('ลาเต้เย็น')).getByRole('checkbox', { name: 'เลือก ลาเต้เย็น' }));
    await user.click(within(await row('บราวนี่')).getByRole('checkbox', { name: 'เลือก บราวนี่' }));
    const bar = screen.getByRole('group', { name: 'จัดการสินค้าที่เลือก' });
    await user.click(within(bar).getByRole('button', { name: 'ปิดขาย' }));
    expect(api.bulkProducts).toHaveBeenCalledWith({ ids: [11, 13], action: 'DEACTIVATE' });
    await waitFor(() => expect(screen.queryByRole('group', { name: 'จัดการสินค้าที่เลือก' })).toBeNull());

    await user.click(screen.getByRole('checkbox', { name: 'เลือกทุกรายการในหน้านี้' }));
    const again = screen.getByRole('group', { name: 'จัดการสินค้าที่เลือก' });
    await user.selectOptions(within(again).getByRole('combobox', { name: 'ย้ายไปหมวด…' }), '2');
    await user.click(within(again).getByRole('button', { name: 'ย้าย' }));
    expect(api.bulkProducts).toHaveBeenLastCalledWith({ ids: [11, 12, 13], action: 'MOVE', categoryId: 2 });
  });

  it('bulkDelete_asksFirst', async () => {
    vi.mocked(api.bulkProducts).mockResolvedValue(1);
    const user = userEvent.setup();
    renderRoute(<ProductsPage />, { path: '/catalog' });
    await user.click(within(await row('ลาเต้เย็น')).getByRole('checkbox', { name: 'เลือก ลาเต้เย็น' }));
    await user.click(
      within(screen.getByRole('group', { name: 'จัดการสินค้าที่เลือก' })).getByRole('button', { name: 'ลบ' }),
    );
    expect(await screen.findByText('ลบสินค้า 1 รายการ?')).toBeTruthy();
    expect(api.bulkProducts).not.toHaveBeenCalled();
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'ลบ' }));
    await waitFor(() => expect(api.bulkProducts).toHaveBeenCalledWith({ ids: [11], action: 'DELETE' }));
  });

  it('employee_canOnlyFlipSoldOut', async () => {
    as('EMPLOYEE');
    vi.mocked(api.setAvailability).mockResolvedValue({ id: 11, available: false, version: 2 });
    const user = userEvent.setup();
    renderRoute(<ProductsPage />, { path: '/catalog' });
    await row('ลาเต้เย็น');
    expect(screen.queryByRole('link', { name: 'เพิ่มสินค้า' })).toBeNull();
    expect(screen.queryByRole('checkbox', { name: 'เลือก ลาเต้เย็น' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'ลาเต้เย็น' })).toBeNull();
    await user.click(screen.getByRole('switch', { name: 'ลาเต้เย็น พร้อมขาย' }));
    expect(api.setAvailability).toHaveBeenCalledWith(11, false);
  });

  it('phoneWidth_showsCards', async () => {
    stubWidth(false, vi.stubGlobal);
    renderRoute(<ProductsPage />, { path: '/catalog' });
    const list = await screen.findByRole('list', { name: 'รายการสินค้า' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
  });
});
