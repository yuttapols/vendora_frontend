import { describe, expect, it } from 'vitest';
import {
  categorySchema,
  moneyToSatang,
  optionGroupsSchema,
  productFormSchema,
  productImageProblem,
  productListQuery,
  stockAdjustSchema,
  stockMovementQuery,
} from './validation';

const errorsOf = (result: {
  success: boolean;
  error?: { issues: { message: string; path: PropertyKey[] }[] };
}) => (result.success ? [] : (result.error?.issues ?? []).map((i) => `${i.path.join('.')}:${i.message}`));

const option = (over: Record<string, unknown> = {}) => ({
  name: 'หวานน้อย',
  nameEn: '',
  price: '0',
  available: true,
  ...over,
});
const group = (over: Record<string, unknown> = {}) => ({
  name: 'ความหวาน',
  nameEn: '',
  minSelect: '1',
  maxSelect: '1',
  options: [option()],
  ...over,
});
const product = (over: Record<string, unknown> = {}) => ({
  categoryId: '3',
  name: '  ลาเต้เย็น ',
  nameEn: '',
  sku: '',
  price: '65.50',
  sortOrder: '0',
  available: true,
  description: '',
  descriptionEn: '',
  trackStock: false,
  lowStockThreshold: '5',
  optionGroups: [],
  ...over,
});

describe('catalog rules match the backend (design §2.1–2.3)', () => {
  it('category_nameRequiredUpTo60_nameEnOptional', () => {
    expect(categorySchema.parse({ name: ' กาแฟ ', nameEn: '', active: true })).toEqual({
      name: 'กาแฟ',
      nameEn: null,
      active: true,
    });
    expect(errorsOf(categorySchema.safeParse({ name: 'ก'.repeat(61), nameEn: '', active: true }))).toEqual([
      'name:validation.maxLength',
    ]);
    expect(errorsOf(categorySchema.safeParse({ name: 'a\u0007', nameEn: '', active: true }))).toEqual([
      'name:error.VALIDATION',
    ]);
  });

  it('money_isBahtWithTwoDecimals_sentAsSatang_BR_P1', () => {
    expect(moneyToSatang('65.5')).toBe(6550);
    expect(moneyToSatang('0.07')).toBe(7);
    expect(moneyToSatang('100000')).toBe(10_000_000);
    expect(moneyToSatang('1,250.25')).toBe(125025);
    for (const bad of ['', '-1', '1.234', '100000.01', 'abc', '1e3']) {
      expect(moneyToSatang(bad), bad).toBeNull();
    }
  });

  it('product_becomesTheRequestBody_withNumbersNotStrings', () => {
    expect(productFormSchema.parse(product())).toEqual({
      categoryId: 3,
      name: 'ลาเต้เย็น',
      nameEn: null,
      sku: null,
      priceSatang: 6550,
      sortOrder: 0,
      available: true,
      description: null,
      descriptionEn: null,
      trackStock: false,
      lowStockThreshold: 5,
      optionGroups: [],
    });
  });

  it('product_rejectsWhatTheBackendRejects', () => {
    const errors = errorsOf(
      productFormSchema.safeParse(
        product({
          categoryId: '',
          name: '',
          nameEn: 'x'.repeat(101),
          sku: 'ab cd',
          price: '100000.01',
          lowStockThreshold: '100001',
          sortOrder: '-1',
          description: 'x'.repeat(501),
        }),
      ),
    );
    expect(errors).toEqual(
      expect.arrayContaining([
        'categoryId:validation.required',
        'name:validation.required',
        'nameEn:validation.maxLength',
        'sku:validation.pattern.sku',
        'price:validation.catalog.price',
        'lowStockThreshold:validation.catalog.wholeNumber',
        'sortOrder:validation.catalog.wholeNumber',
        'description:validation.maxLength',
      ]),
    );
    expect(productFormSchema.safeParse(product({ sku: 'LATTE-01.v2_x' })).success).toBe(true);
    // C1 control characters are \p{Cc} for the backend too.
    expect(errorsOf(productFormSchema.safeParse(product({ name: 'a\u0085b' })))).toEqual([
      'name:error.VALIDATION',
    ]);
    expect(productFormSchema.safeParse(product({ sku: 'x'.repeat(41) })).success).toBe(false);
  });

  it('description_staysOnOneLine_becauseTheBackendRefusesLineBreaks', () => {
    const r = productFormSchema.safeParse(
      product({ description: 'นมสด\r\nกาแฟ\tเข้ม \n\n หอม', descriptionEn: ' \n ' }),
    );
    expect(r.success && r.data.description).toBe('นมสด กาแฟ เข้ม หอม');
    expect(r.success && r.data.descriptionEn).toBe(null);
  });

  it('optionGroups_minMaxAndCount_BR_P3', () => {
    expect(errorsOf(optionGroupsSchema.safeParse([group({ minSelect: '2', maxSelect: '1' })]))).toEqual([
      '0.minSelect:validation.option.minAboveMax',
    ]);
    expect(errorsOf(optionGroupsSchema.safeParse([group({ minSelect: '0', maxSelect: '0' })]))).toEqual([
      '0.maxSelect:validation.catalog.maxSelectCount',
    ]);
    expect(errorsOf(optionGroupsSchema.safeParse([group({ maxSelect: '2' })]))).toEqual([
      '0.maxSelect:validation.option.maxAboveOptions',
    ]);
    // Both wrong: the backend reports min > max first, and so does the form.
    expect(
      errorsOf(optionGroupsSchema.safeParse([group({ minSelect: '3', maxSelect: '2' })])),
    ).toEqual(['0.minSelect:validation.option.minAboveMax']);
    expect(errorsOf(optionGroupsSchema.safeParse([group({ options: [] })]))).toEqual([
      '0.options:validation.catalog.options',
    ]);
    const thirtyOne = Array.from({ length: 31 }, (_, i) => option({ name: `o${i}` }));
    expect(errorsOf(optionGroupsSchema.safeParse([group({ options: thirtyOne })]))).toContain(
      '0.options:validation.catalog.options',
    );
    expect(optionGroupsSchema.safeParse(Array.from({ length: 21 }, () => group())).success).toBe(false);
  });

  it('optionGroups_keepIds_andPriceDeltaIsPositiveSatang_BR_P4', () => {
    const [parsed] = optionGroupsSchema.parse([
      group({ id: 11, options: [option({ id: 9001, price: '10' }), option({ name: 'หวานมาก' })] }),
    ]);
    expect(parsed).toEqual({
      id: 11,
      name: 'ความหวาน',
      nameEn: null,
      minSelect: 1,
      maxSelect: 1,
      options: [
        { id: 9001, name: 'หวานน้อย', nameEn: null, priceDeltaSatang: 1000, available: true },
        { name: 'หวานมาก', nameEn: null, priceDeltaSatang: 0, available: true },
      ],
    });
    expect(errorsOf(optionGroupsSchema.safeParse([group({ options: [option({ price: '-5' })] })]))).toEqual([
      '0.options.0.price:validation.catalog.price',
    ]);
  });

  it('stockRestock_isPositiveUpTo100000_noteOptional', () => {
    expect(stockAdjustSchema.parse({ type: 'RESTOCK', direction: 'OUT', amount: '12', note: '' })).toEqual({
      type: 'RESTOCK',
      quantity: 12,
      note: null,
    });
    expect(
      errorsOf(stockAdjustSchema.safeParse({ type: 'RESTOCK', direction: 'IN', amount: '0', note: '' })),
    ).toEqual(['amount:validation.stock.quantity']);
    expect(
      errorsOf(stockAdjustSchema.safeParse({ type: 'RESTOCK', direction: 'IN', amount: '100001', note: '' })),
    ).toEqual(['amount:validation.stock.quantity']);
  });

  it('stockAdjust_isSignedAndNeedsANote_BR_S6', () => {
    expect(
      stockAdjustSchema.parse({ type: 'ADJUST', direction: 'OUT', amount: '3', note: ' แก้วแตก ' }),
    ).toEqual({ type: 'ADJUST', quantity: -3, note: 'แก้วแตก' });
    expect(
      errorsOf(stockAdjustSchema.safeParse({ type: 'ADJUST', direction: 'IN', amount: '3', note: ' ' })),
    ).toEqual(['note:validation.required']);
    expect(
      errorsOf(
        stockAdjustSchema.safeParse({ type: 'ADJUST', direction: 'IN', amount: '1', note: 'x'.repeat(201) }),
      ),
    ).toEqual(['note:validation.maxLength']);
  });

  it('urlQueries_dropTamperedValues', () => {
    expect(
      productListQuery.parse({
        q: ' latte ',
        categoryId: '3',
        available: 'false',
        lowStock: 'true',
        page: '2',
      }),
    ).toEqual({ q: 'latte', categoryId: 3, available: false, lowStock: true, page: 2 });
    expect(productListQuery.parse({ categoryId: '1 OR 1=1', available: 'yes', page: '-1' })).toEqual({
      page: 0,
    });
    expect(
      stockMovementQuery.parse({ productId: '5', reason: 'RESTOCK', from: '2026-12-01', to: '2026-12-13' }),
    ).toEqual({ productId: 5, reason: 'RESTOCK', from: '2026-12-01', to: '2026-12-13' });
    expect(stockMovementQuery.parse({ reason: 'DROP', from: '2026-12-31', to: '2026-12-01' })).toEqual({
      from: '2026-12-31',
    });
  });
});

describe('productImageProblem', () => {
  const file = (type: string, size: number) => new File([new Uint8Array(size)], 'p', { type });

  it('productImage_jpegPngWebpUpTo5MB', () => {
    expect(productImageProblem(file('image/jpeg', 1000))).toBeNull();
    expect(productImageProblem(file('image/png', 1000))).toBeNull();
    expect(productImageProblem(file('image/webp', 5 * 1024 * 1024))).toBeNull();
  });

  it('productImage_otherTypesAndOver5MB_areRefused', () => {
    expect(productImageProblem(file('image/gif', 1000))).toBe('error.UNSUPPORTED_FILE_TYPE');
    expect(productImageProblem(file('image/svg+xml', 1000))).toBe('error.UNSUPPORTED_FILE_TYPE');
    expect(productImageProblem(file('application/pdf', 1000))).toBe('error.UNSUPPORTED_FILE_TYPE');
    expect(productImageProblem(file('', 1000))).toBe('error.UNSUPPORTED_FILE_TYPE');
    expect(productImageProblem(file('image/png', 5 * 1024 * 1024 + 1))).toBe('error.FILE_TOO_LARGE');
  });
});
