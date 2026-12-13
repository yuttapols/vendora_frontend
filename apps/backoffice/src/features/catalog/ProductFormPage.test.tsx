import { ApiError, type Product } from '@vendora/api-client';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { toast } from '@vendora/ui';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authStore } from '../../lib/auth-store';
import { meFixture, stubWidth } from '../../test/fixtures';
import { renderRoute } from '../../test/render';
import * as api from './api';
import { formPath, ProductFormPage } from './ProductFormPage';

vi.mock('./api', () => ({
  catalogKeys: {
    all: ['catalog'],
    categories: ['catalog', 'categories'],
    product: (id: number) => ['catalog', 'product', id],
  },
  listCategories: vi.fn(),
  getProduct: vi.fn(),
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  putOptionGroups: vi.fn(),
  deleteProduct: vi.fn(),
  setAvailability: vi.fn(),
  uploadProductImage: vi.fn(),
}));

const PRODUCT: Product = {
  id: 7,
  categoryId: 2,
  name: 'ลาเต้เย็น',
  nameEn: 'Iced latte',
  description: null,
  descriptionEn: null,
  sku: 'LATTE',
  priceSatang: 6500,
  imageUrl: null,
  thumbnailUrl: null,
  available: true,
  trackStock: true,
  stockQty: 12,
  lowStockThreshold: 5,
  lowStock: false,
  soldOut: false,
  sortOrder: 0,
  version: 4,
  optionGroups: [
    {
      id: 11,
      name: 'ความหวาน',
      nameEn: null,
      minSelect: 1,
      maxSelect: 1,
      options: [
        { id: 901, name: 'หวานน้อย', nameEn: null, priceDeltaSatang: 0, available: true },
        { id: 902, name: 'หวานปกติ', nameEn: null, priceDeltaSatang: 0, available: true },
      ],
    },
  ],
};

const open = (at: string) => renderRoute(<ProductFormPage />, { path: '/catalog/products/:id', at });

describe('ProductFormPage', () => {
  beforeEach(() => {
    authStore.setState({
      status: 'authenticated',
      accessToken: 't',
      me: meFixture('ADMIN_COMPANY', ['STOCK']),
    });
    vi.mocked(api.listCategories).mockResolvedValue([
      { id: 1, name: 'ขนม', sortOrder: 1, active: true, itemCount: 0 },
      { id: 2, name: 'กาแฟ', sortOrder: 2, active: true, itemCount: 1 },
    ]);
    vi.mocked(api.getProduct).mockResolvedValue(PRODUCT);
    stubWidth(true, vi.stubGlobal);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('serverFieldNames_mapToFormFields', () => {
    expect(formPath('groups[1].minSelect')).toBe('optionGroups.1.minSelect');
    expect(formPath('optionGroups[0].options[2].priceDeltaSatang')).toBe('optionGroups.0.options.2.price');
    expect(formPath('priceSatang')).toBe('price');
  });

  it('create_sendsSatangAndOptions_thenOpensTheProduct', async () => {
    vi.mocked(api.createProduct).mockResolvedValue({ ...PRODUCT, id: 99 });
    const user = userEvent.setup();
    renderRoute(<ProductFormPage />, { path: '/catalog/products/new' });
    await user.type(await screen.findByLabelText('ชื่อ'), 'ชาไทย');
    await user.type(screen.getByLabelText('ราคา (บาท)'), '45.5');
    expect(screen.queryByLabelText(/สต็อก.*คงเหลือ/)).toBeNull(); // no stock box in the form (Q5)
    await user.click(screen.getByRole('button', { name: 'เพิ่มกลุ่มตัวเลือก' }));
    await user.type(screen.getByLabelText('ชื่อกลุ่ม'), 'ขนาด');
    await user.type(screen.getByLabelText('ตัวเลือกที่ 1'), 'ใหญ่');
    const delta = screen.getByLabelText('ราคาเพิ่ม (บาท)');
    await user.clear(delta);
    await user.type(delta, '10');
    await user.click(screen.getByRole('button', { name: 'สร้างสินค้า' }));
    await waitFor(() => expect(api.createProduct).toHaveBeenCalled());
    expect(vi.mocked(api.createProduct).mock.calls[0]![0]).toEqual({
      categoryId: 1,
      name: 'ชาไทย',
      nameEn: null,
      sku: null,
      priceSatang: 4550,
      sortOrder: 0,
      available: true,
      description: null,
      descriptionEn: null,
      trackStock: false,
      lowStockThreshold: 5,
      optionGroups: [
        {
          name: 'ขนาด',
          nameEn: null,
          minSelect: 0,
          maxSelect: 1,
          options: [{ name: 'ใหญ่', nameEn: null, priceDeltaSatang: 1000, available: true }],
        },
      ],
    });
    expect(await screen.findByTestId('where')).toHaveProperty('textContent', '/catalog/products/99');
  });

  it('minAboveMax_isCaughtBeforeSending_BR_P3', async () => {
    const user = userEvent.setup();
    open('/catalog/products/7');
    const min = await screen.findByLabelText('ต้องเลือกอย่างน้อย');
    await user.clear(min);
    await user.type(min, '3');
    await user.click(screen.getByRole('button', { name: 'บันทึก' }));
    // The text is the backend's (app_messages); tests load none, so the key shows.
    expect(await screen.findByText('validation.option.minAboveMax')).toBeTruthy();
    expect(api.putOptionGroups).not.toHaveBeenCalled();
    expect(api.updateProduct).not.toHaveBeenCalled();
    expect(screen.getByLabelText('ต้องเลือกอย่างน้อย').getAttribute('aria-invalid')).toBe('true');
  });

  it('editPrice_putsWithTheVersion_andLeavesOptionsAlone', async () => {
    vi.mocked(api.updateProduct).mockResolvedValue({
      ...PRODUCT,
      priceSatang: 7000,
      version: 5,
      optionGroups: undefined,
    });
    const user = userEvent.setup();
    open('/catalog/products/7');
    const price = await screen.findByLabelText('ราคา (บาท)');
    expect((price as HTMLInputElement).value).toBe('65');
    await user.clear(price);
    await user.type(price, '70');
    await user.click(screen.getByRole('button', { name: 'บันทึก' }));
    await waitFor(() => expect(api.updateProduct).toHaveBeenCalled());
    expect(vi.mocked(api.updateProduct).mock.calls[0]).toEqual([
      7,
      expect.objectContaining({ priceSatang: 7000, version: 4, categoryId: 2, sku: 'LATTE' }),
    ]);
    expect(api.putOptionGroups).not.toHaveBeenCalled();
  });

  it('editOptions_putsTheWholeSetWithIds_andTheLatestVersion', async () => {
    vi.mocked(api.putOptionGroups).mockResolvedValue({ ...PRODUCT, version: 5 });
    const user = userEvent.setup();
    open('/catalog/products/7');
    await user.click(await screen.findByRole('button', { name: 'ลบตัวเลือกที่ 2' }));
    await user.click(screen.getByRole('button', { name: 'บันทึก' }));
    await waitFor(() => expect(api.putOptionGroups).toHaveBeenCalled());
    expect(api.updateProduct).not.toHaveBeenCalled();
    expect(vi.mocked(api.putOptionGroups).mock.calls[0]).toEqual([
      7,
      4,
      [
        {
          id: 11,
          name: 'ความหวาน',
          nameEn: null,
          minSelect: 1,
          maxSelect: 1,
          options: [{ id: 901, name: 'หวานน้อย', nameEn: null, priceDeltaSatang: 0, available: true }],
        },
      ],
    ]);
  });

  it('conflict_loadsTheLatest_keepsWhatWasTyped_andSavesWithTheNewVersion_09_5', async () => {
    // A stock adjustment raised the version (4 → 6) and someone renamed the English name meanwhile.
    vi.mocked(api.updateProduct)
      .mockRejectedValueOnce(new ApiError(409, 'ER-000-005', 'ข้อมูลถูกแก้ไขโดยผู้อื่น กรุณาโหลดใหม่', null))
      .mockResolvedValueOnce({ ...PRODUCT, name: 'ลาเต้เย็น พิเศษ', nameEn: 'Iced latte (new)', version: 7 });
    const user = userEvent.setup();
    open('/catalog/products/7');
    const name = await screen.findByLabelText('ชื่อ');
    await user.type(name, ' พิเศษ');
    vi.mocked(api.getProduct).mockResolvedValue({
      ...PRODUCT,
      nameEn: 'Iced latte (new)',
      stockQty: 30,
      version: 6,
    });
    await user.click(screen.getByRole('button', { name: 'บันทึก' }));
    expect(await screen.findByText(/โหลดข้อมูลล่าสุดแล้ว และเก็บสิ่งที่คุณแก้ไว้/)).toBeTruthy();
    expect((screen.getByLabelText('ชื่อ') as HTMLInputElement).value).toBe('ลาเต้เย็น พิเศษ');
    expect((screen.getAllByLabelText(/ชื่อภาษาอังกฤษ/)[0] as HTMLInputElement).value).toBe('Iced latte (new)');
    expect(screen.getByText(/คงเหลือ 30 ชิ้น/)).toBeTruthy();
    expect(api.updateProduct).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'บันทึก' }));
    await waitFor(() => expect(api.updateProduct).toHaveBeenCalledTimes(2));
    expect(vi.mocked(api.updateProduct).mock.calls[1]).toEqual([
      7,
      expect.objectContaining({ name: 'ลาเต้เย็น พิเศษ', nameEn: 'Iced latte (new)', version: 6 }),
    ]);
  });

  it('description_enterDoesNotBreakTheLine', async () => {
    const user = userEvent.setup();
    open('/catalog/products/7');
    const box = (await screen.findAllByLabelText(/^รายละเอียด/)).find((e) => e.tagName === 'TEXTAREA')!;
    await user.type(box, 'นมสด{Enter}กาแฟ');
    expect((box as HTMLTextAreaElement).value).toBe('นมสดกาแฟ');
  });

  it('serverErrors_landOnTheirFields', async () => {
    vi.mocked(api.putOptionGroups).mockRejectedValue(
      new ApiError(400, 'ER-000-001', 'x', {
        fieldErrors: [{ field: 'groups[0].maxSelect', message: 'เลือกได้มากสุดเกินจำนวนตัวเลือก' }],
      }),
    );
    vi.mocked(api.updateProduct).mockRejectedValue(new ApiError(409, 'ER-003-003', 'รหัสสินค้านี้ถูกใช้แล้ว', null));
    const user = userEvent.setup();
    open('/catalog/products/7');
    await user.click(await screen.findByRole('button', { name: 'ลบตัวเลือกที่ 2' }));
    await user.click(screen.getByRole('button', { name: 'บันทึก' }));
    expect(await screen.findByText('เลือกได้มากสุดเกินจำนวนตัวเลือก')).toBeTruthy();

    await user.type(screen.getByLabelText('รหัสสินค้า (SKU)'), '2');
    await user.click(screen.getByRole('button', { name: 'บันทึก' }));
    expect(await screen.findByText('รหัสสินค้านี้ถูกใช้แล้ว')).toBeTruthy();
  });

  it('delete_asksThenGoesBackToTheList', async () => {
    vi.mocked(api.deleteProduct).mockResolvedValue();
    const user = userEvent.setup();
    open('/catalog/products/7');
    await user.click(await screen.findByRole('button', { name: 'ลบสินค้า' }));
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'ลบ' }));
    await waitFor(() => expect(api.deleteProduct).toHaveBeenCalledWith(7));
    expect(await screen.findByTestId('where')).toHaveProperty('textContent', '/catalog');
  });

  it('badId_isNotFound_notTheAddForm', async () => {
    open('/catalog/products/1%20OR%201');
    expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'สร้างสินค้า' })).toBeNull();
    expect(api.getProduct).not.toHaveBeenCalled();
  });

  describe('picture', () => {
    const NEW = {
      imageUrl: 'https://res.cloudinary.com/demo/image/upload/t_product_1200/v1/new',
      thumbnailUrl: 'https://res.cloudinary.com/demo/image/upload/t_product_400/v1/new',
      version: 5,
    };
    const png = () =>
      new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'latte.png', { type: 'image/png' });
    const pick = async (file: File) =>
      fireEvent.change(await screen.findByLabelText('อัปโหลดรูป'), { target: { files: [file] } });
    const picture = () => screen.queryByRole('img', { name: 'รูปสินค้า' })?.getAttribute('src');

    it('upload_sendsTheFile_showsTheNewPicture_andTheNextSaveUsesItsVersion', async () => {
      vi.mocked(api.uploadProductImage).mockResolvedValue(NEW);
      vi.mocked(api.updateProduct).mockResolvedValue({ ...PRODUCT, ...NEW, version: 6 });
      const user = userEvent.setup();
      open('/catalog/products/7');
      await pick(png());
      await waitFor(() => expect(picture()).toBe(NEW.imageUrl));
      expect(vi.mocked(api.uploadProductImage).mock.calls[0]?.[0]).toBe(7);
      expect((vi.mocked(api.uploadProductImage).mock.calls[0]?.[1] as File).name).toBe('latte.png');
      const price = screen.getByLabelText('ราคา (บาท)');
      await user.clear(price);
      await user.type(price, '70');
      await user.click(screen.getByRole('button', { name: 'บันทึก' }));
      await waitFor(() => expect(api.updateProduct).toHaveBeenCalled());
      expect(vi.mocked(api.updateProduct).mock.calls[0]?.[1]).toMatchObject({ version: 5 });
    });

    it('wrongTypeOrTooBig_isSaidAtTheField_andNeverSent', async () => {
      open('/catalog/products/7');
      await pick(new File(['<svg onload="alert(1)"/>'], 'x.svg', { type: 'image/svg+xml' }));
      expect((await screen.findByRole('alert')).textContent).toBe('error.UNSUPPORTED_FILE_TYPE');
      await pick(new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.jpg', { type: 'image/jpeg' }));
      await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('error.FILE_TOO_LARGE'));
      expect(api.uploadProductImage).not.toHaveBeenCalled();
    });

    it('serverRefuses_showsItsMessageAtTheField_notAToast', async () => {
      vi.mocked(api.uploadProductImage).mockRejectedValue(
        new ApiError(415, 'ER-000-009', 'ไฟล์ต้องเป็น JPEG, PNG หรือ WebP', null),
      );
      const toasted = vi.spyOn(toast, 'error');
      open('/catalog/products/7');
      await pick(png());
      expect((await screen.findByRole('alert')).textContent).toBe('ไฟล์ต้องเป็น JPEG, PNG หรือ WebP');
      expect(toasted).not.toHaveBeenCalled();
      expect(picture()).toBeUndefined(); // still no picture
    });

    it('newProduct_cannotUploadYet', async () => {
      renderRoute(<ProductFormPage />, { path: '/catalog/products/new' });
      const input = (await screen.findByLabelText('อัปโหลดรูป')) as HTMLInputElement;
      expect(input.disabled).toBe(true);
      expect(screen.getByText('สร้างสินค้าก่อน จึงจะใส่รูปได้')).toBeTruthy();
    });
  });
});
