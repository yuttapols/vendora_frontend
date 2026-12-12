import { ApiError } from '@vendora/api-client';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authStore } from '../../lib/auth-store';
import i18n from '../../lib/i18n';
import { meFixture, stubWidth } from '../../test/fixtures';
import { renderRoute } from '../../test/render';
import * as api from './api';
import { CategoriesPage } from './CategoriesPage';

vi.mock('./api', () => ({
  catalogKeys: { all: ['catalog'], categories: ['catalog', 'categories'] },
  listCategories: vi.fn(),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
  deleteCategory: vi.fn(),
  reorderCategories: vi.fn(),
  setAvailability: vi.fn(),
}));

const CATS = [
  { id: 1, name: 'กาแฟ', nameEn: 'Coffee', sortOrder: 1, active: true, itemCount: 4 },
  { id: 2, name: 'ชา', nameEn: null, sortOrder: 2, active: false, itemCount: 0 },
  { id: 3, name: 'เบเกอรี่', nameEn: null, sortOrder: 3, active: true, itemCount: 1 },
];

const as = (role: 'ADMIN_COMPANY' | 'EMPLOYEE') =>
  authStore.setState({ status: 'authenticated', accessToken: 't', me: meFixture(role, ['STOCK']) });
const row = async (name: string) => (await screen.findByText(name)).closest('tr') as HTMLElement;

describe('CategoriesPage', () => {
  beforeEach(() => {
    as('ADMIN_COMPANY');
    vi.mocked(api.listCategories).mockResolvedValue(CATS);
    stubWidth(true, vi.stubGlobal);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    void i18n.changeLanguage('th');
  });

  it('moveDown_sendsEveryIdInTheNewOrder', async () => {
    vi.mocked(api.reorderCategories).mockResolvedValue([CATS[1]!, CATS[0]!, CATS[2]!]);
    const user = userEvent.setup();
    renderRoute(<CategoriesPage />);
    await user.click(within(await row('กาแฟ')).getByRole('button', { name: 'เลื่อน กาแฟ ลง' }));
    expect(api.reorderCategories).toHaveBeenCalledWith([2, 1, 3]);
    const up = within(await row('กาแฟ')).getByRole('button', { name: 'เลื่อน กาแฟ ขึ้น' }) as HTMLButtonElement;
    await waitFor(() => expect(up.disabled).toBe(false)); // no longer first
  });

  it('delete_onlyWhenEmpty_andAsksFirst', async () => {
    vi.mocked(api.deleteCategory).mockResolvedValue();
    const user = userEvent.setup();
    renderRoute(<CategoriesPage />);
    const full = within(await row('กาแฟ')).getByRole('button', { name: 'ลบ กาแฟ' }) as HTMLButtonElement;
    expect(full.disabled).toBe(true);
    await user.click(within(await row('ชา')).getByRole('button', { name: 'ลบ ชา' }));
    await user.click(await screen.findByRole('button', { name: 'ลบ' }));
    await waitFor(() => expect(api.deleteCategory).toHaveBeenCalledWith(2));
  });

  it('notEmptyFromServer_showsItsMessage', async () => {
    vi.mocked(api.deleteCategory).mockRejectedValue(new ApiError(409, 'ER-003-001', 'หมวดนี้ยังมีสินค้า', null));
    const user = userEvent.setup();
    renderRoute(<CategoriesPage />);
    await user.click(within(await row('ชา')).getByRole('button', { name: 'ลบ ชา' }));
    await user.click(await screen.findByRole('button', { name: 'ลบ' }));
    expect(await screen.findByText('หมวดนี้ยังมีสินค้า')).toBeTruthy();
  });

  it('switch_turnsACategoryOffWithItsName', async () => {
    vi.mocked(api.updateCategory).mockResolvedValue({ ...CATS[0]!, active: false });
    const user = userEvent.setup();
    renderRoute(<CategoriesPage />);
    await user.click(await screen.findByRole('switch', { name: 'แสดงหมวด กาแฟ บนหน้าร้าน' }));
    expect(api.updateCategory).toHaveBeenCalledWith(1, { name: 'กาแฟ', nameEn: 'Coffee', active: false });
  });

  it('add_duplicateName_showsTheErrorAtTheField', async () => {
    vi.mocked(api.createCategory).mockRejectedValue(new ApiError(409, 'ER-003-002', 'มีหมวดชื่อนี้แล้ว', null));
    const user = userEvent.setup();
    renderRoute(<CategoriesPage />);
    await user.click(await screen.findByRole('button', { name: 'เพิ่มหมวด' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('ชื่อ'), '  กาแฟ ');
    await user.click(within(dialog).getByRole('button', { name: 'บันทึก' }));
    expect(await within(dialog).findByText('มีหมวดชื่อนี้แล้ว')).toBeTruthy();
    expect(api.createCategory).toHaveBeenCalledWith({ name: 'กาแฟ', nameEn: null, active: true });
  });

  it('employee_seesTheListButNoEditing', async () => {
    as('EMPLOYEE');
    renderRoute(<CategoriesPage />);
    await row('กาแฟ');
    expect(screen.queryByRole('button', { name: 'เพิ่มหมวด' })).toBeNull();
    expect(screen.queryByRole('switch')).toBeNull();
    expect(screen.queryByRole('button', { name: 'ลบ ชา' })).toBeNull();
    expect(screen.getByText('ซ่อน')).toBeTruthy();
  });

  it('english_andPhoneWidth', async () => {
    await i18n.changeLanguage('en');
    stubWidth(false, vi.stubGlobal);
    renderRoute(<CategoriesPage />);
    const list = await screen.findByRole('list', { name: 'Categories' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Add category' })).toBeTruthy();
  });
});
