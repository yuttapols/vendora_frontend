import { describe, expect, it } from 'vitest';
import { checkLogoFile, paymentFormSchema } from './schema';

const base = {
  cashEnabled: true,
  promptpayEnabled: false,
  promptpayId: '',
  promptpayAccountName: '',
  bankTransferEnabled: false,
  bankCode: '',
  bankName: '',
  bankAccountName: '',
  bankAccountNo: '',
  slipUploadEnabled: true,
};

describe('settings schemas', () => {
  it('payment_emptyOptionalFieldsBecomeNull', () => {
    const r = paymentFormSchema.safeParse(base);
    expect(r.success && r.data.promptpayId).toBeNull();
  });

  it('payment_bankFieldsRequiredOnlyWhenEnabled', () => {
    const r = paymentFormSchema.safeParse({ ...base, bankTransferEnabled: true });
    expect(r.success).toBe(false);
    expect(r.error?.issues.map((i) => i.path[0]).sort()).toEqual([
      'bankAccountName',
      'bankAccountNo',
      'bankName',
    ]);
  });

  it('logo_rejectsWrongTypeAndOver2MB', () => {
    const file = (type: string, size: number) => new File([new Uint8Array(size)], 'logo', { type });
    expect(checkLogoFile(file('image/png', 1000))).toBeNull();
    expect(checkLogoFile(file('image/gif', 1000))).toBe('error.UNSUPPORTED_FILE_TYPE');
    expect(checkLogoFile(file('image/svg+xml', 1000))).toBe('error.UNSUPPORTED_FILE_TYPE');
    expect(checkLogoFile(file('image/webp', 2 * 1024 * 1024 + 1))).toBe('error.FILE_TOO_LARGE');
  });
});
