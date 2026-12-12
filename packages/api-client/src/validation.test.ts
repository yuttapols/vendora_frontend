import { describe, expect, it } from 'vitest';
import {
  customerRegisterFormSchema,
  customerLoginSchema,
  auditLogQuery,
  bankAccountNo,
  consoleCreateCompanySchema,
  consoleShopQuery,
  createSuperAdminSchema,
  suspendCompanySchema,
  businessHoursSchema,
  customerRegisterSchema,
  email,
  hexColor,
  loginSchema,
  passwordRules,
  paymentSettingsSchema,
  personName,
  profileSchema,
  phone,
  promptpayId,
  shopName,
  signupSchema,
  slug,
  taxId,
} from './validation';

const errorsOf = (result: {
  success: boolean;
  error?: { issues: { message: string; path: PropertyKey[] }[] };
}) => (result.success ? [] : (result.error?.issues ?? []).map((i) => `${i.path.join('.')}:${i.message}`));

describe('field types match the backend', () => {
  it('email_isTrimmedAndLimited', () => {
    expect(email.parse('  owner@vendora.app ')).toBe('owner@vendora.app');
    expect(email.safeParse(`${'a'.repeat(250)}@x.co`).success).toBe(false);
    expect(email.safeParse('not-an-email').success).toBe(false);
  });

  it('email_headerInjectionRejected', () => {
    expect(email.safeParse('a@b.co\r\nBcc: victim@x.co').success).toBe(false);
  });

  it('slug_isNormalizedBeforeChecks_BR_C1', () => {
    expect(slug.parse(' Vendora-Coffee ')).toBe('vendora-coffee');
    for (const bad of ['ab', '-abc', 'abc-', 'a_b_c', 'ร้านกาแฟ', 'a'.repeat(41)]) {
      expect(slug.safeParse(bad).success, bad).toBe(false);
    }
    expect(errorsOf(slug.safeParse('ADMIN'))).toEqual([':error.SLUG_RESERVED']);
  });

  it('patterns_followBackendRegex', () => {
    expect(phone.safeParse('0812345678').success).toBe(true);
    expect(phone.safeParse('081234567890').success).toBe(false);
    expect(promptpayId.safeParse('1234567890123').success).toBe(true);
    expect(promptpayId.safeParse('12345').success).toBe(false);
    expect(bankAccountNo.safeParse('123456789').success).toBe(false);
    expect(taxId.safeParse('0105556000001').success).toBe(true);
    expect(hexColor.safeParse('#1A2b3C').success).toBe(true);
    expect(hexColor.safeParse('red').success).toBe(false);
  });

  it('personName_isLettersOnly', () => {
    for (const ok of ['ณัฐวุฒิ ใจดี', "Anne-Marie O'Neil Jr.", 'José']) {
      expect(personName.safeParse(ok).success, ok).toBe(true);
    }
    for (const bad of ['สมชาย99', 'a@b.co', '<b>', '---']) {
      expect(errorsOf(personName.safeParse(bad)), bad).toEqual([':validation.pattern.personName']);
    }
    expect(errorsOf(personName.safeParse(' '))).toEqual([':validation.required']);
  });

  it('passwordRules_tellWhichPartIsMissing', () => {
    expect(passwordRules('')).toEqual({ length: false, letter: false, digit: false });
    expect(passwordRules('ร้านกาแฟ')).toEqual({ length: true, letter: true, digit: false });
    expect(passwordRules('1234')).toEqual({ length: false, letter: false, digit: true });
    // 72 bytes is bcrypt's limit: 30 Thai letters are already 90
    expect(passwordRules(`${'ก'.repeat(30)}1`).length).toBe(false);
  });

  it('textLength_matchesDtoSize', () => {
    expect(shopName.safeParse('x'.repeat(120)).success).toBe(true);
    expect(errorsOf(shopName.safeParse('x'.repeat(121)))).toEqual([':validation.maxLength']);
    expect(errorsOf(shopName.safeParse('   '))).toEqual([':validation.required']);
  });
});

describe('form schemas', () => {
  const signup = {
    email: 'owner@vendora.app',
    password: 'ร้านกาแฟ2026',
    fullName: 'มายด์',
    shopName: 'Vendora Coffee',
    slug: 'vendora-coffee',
    shopType: 'RETAIL_QUEUE',
    locale: 'th',
  };

  it('signup_acceptsThaiPasswordWithDigit', () => {
    expect(signupSchema.safeParse(signup).success).toBe(true);
  });

  it('BR_U2_passwordRules', () => {
    const bad = (password: string) => errorsOf(signupSchema.safeParse({ ...signup, password }));
    expect(bad('short1')).toEqual(['password:error.PASSWORD_POLICY']);
    expect(bad('onlyletters')).toEqual(['password:error.PASSWORD_POLICY']);
    expect(bad('12345678')).toEqual(['password:error.PASSWORD_POLICY']);
    expect(bad(`${'รหัสผ่านยาวมาก'.repeat(3)}1`)).toEqual(['password:error.PASSWORD_POLICY']);
    expect(
      errorsOf(
        signupSchema.safeParse({ ...signup, email: 'owner1@vendora.app', password: 'OWNER1@vendora.app' }),
      ),
    ).toEqual(['password:error.PASSWORD_POLICY']);
  });

  it('signup_weakPassword_isReportedEvenBeforeTheEmailIsFilledIn', () => {
    expect(errorsOf(signupSchema.safeParse({ ...signup, email: '', password: 'abc' }))).toEqual([
      'email:validation.required',
      'password:error.PASSWORD_POLICY',
    ]);
  });

  it('enumFields_onlyAllowKnownValues', () => {
    expect(errorsOf(signupSchema.safeParse({ ...signup, shopType: 'OTHER', locale: 'jp' }))).toEqual([
      'shopType:validation.oneOf',
      'locale:validation.oneOf',
    ]);
  });

  it('login_requiresBothFields', () => {
    expect(errorsOf(loginSchema.safeParse({ email: '', password: '' }))).toEqual([
      'email:validation.required',
      'password:validation.required',
    ]);
  });

  it('emptyOptionalFields_areSentAsNull', () => {
    const parsed = paymentSettingsSchema.parse({
      cashEnabled: true,
      promptpayEnabled: false,
      promptpayId: ' ',
      promptpayAccountName: '',
      bankTransferEnabled: false,
      bankCode: '',
      bankName: '',
      bankAccountName: '',
      bankAccountNo: '',
      slipUploadEnabled: true,
    });
    expect(parsed.promptpayId).toBeNull();
    expect(parsed.bankAccountNo).toBeNull();
  });

  it('BR_C7_enabledMethodsNeedTheirDetails', () => {
    const base = {
      cashEnabled: false,
      promptpayEnabled: true,
      promptpayId: '',
      promptpayAccountName: '',
      bankTransferEnabled: true,
      bankCode: '',
      bankName: '',
      bankAccountName: '',
      bankAccountNo: '',
      slipUploadEnabled: true,
    };
    expect(errorsOf(paymentSettingsSchema.safeParse(base))).toEqual([
      'promptpayId:validation.required',
      'bankCode:validation.required',
      'bankAccountName:validation.required',
      'bankAccountNo:validation.required',
    ]);
  });

  it('businessHours_needSevenDistinctDays', () => {
    const week = [1, 2, 3, 4, 5, 6, 7].map((d) => ({
      dayOfWeek: d,
      closed: false,
      open: '10:00',
      close: '20:00',
    }));
    expect(businessHoursSchema.safeParse(week).success).toBe(true);
    expect(errorsOf(businessHoursSchema.safeParse(week.slice(0, 6)))).toEqual([
      ':validation.businessHours.sevenDays',
    ]);
    const sameTime = week.map((d) => (d.dayOfWeek === 1 ? { ...d, close: '10:00' } : d));
    expect(errorsOf(businessHoursSchema.safeParse(sameTime))).toEqual([
      '0.close:validation.businessHours.sameTime',
    ]);
    expect(businessHoursSchema.safeParse(week.map((d) => ({ ...d, open: '25:00' }))).success).toBe(false);
  });

  it('BR_U5_customerNeedsPhoneOrEmail', () => {
    const base = { password: 'pass1234', displayName: 'มายด์' };
    expect(customerRegisterSchema.safeParse({ ...base, phone: '0812345678' }).success).toBe(true);
    expect(errorsOf(customerRegisterSchema.safeParse({ ...base, phone: '', email: '' }))).toEqual([
      'phone:validation.required',
    ]);
  });

  it('customer_wordsWithoutAnAt_areTreatedAsAMistypedEmail', () => {
    const at = (identifier: string) =>
      errorsOf(customerRegisterFormSchema.safeParse({ identifier, password: 'pass1234', displayName: 'A' }));
    expect(at('somchai.shop')).toEqual(['identifier:validation.email']);
    expect(at('0812')).toEqual(['identifier:validation.pattern.phone']);
  });

  it('console_suspendReasonRequiredAndCapped', () => {
    expect(errorsOf(suspendCompanySchema.safeParse({ reason: '   ' }))).toEqual([
      'reason:validation.required',
    ]);
    expect(errorsOf(suspendCompanySchema.safeParse({ reason: 'x'.repeat(301) }))).toEqual([
      'reason:validation.maxLength',
    ]);
    expect(suspendCompanySchema.parse({ reason: '  ค้างชำระ  ' })).toEqual({ reason: 'ค้างชำระ' });
  });

  it('console_createCompanyMatchesBackendRequest', () => {
    const ok = {
      shopName: 'ร้านใหม่',
      slug: 'new-shop',
      shopType: 'RETAIL_QUEUE',
      locale: 'th',
      ownerEmail: ' Owner@Shop.test ',
      ownerFullName: 'เจ้าของ',
    };
    expect(consoleCreateCompanySchema.parse(ok).ownerEmail).toBe('Owner@Shop.test');
    expect(consoleCreateCompanySchema.safeParse({ ...ok, slug: 'admin' }).success).toBe(false);
    expect(consoleCreateCompanySchema.safeParse({ ...ok, shopType: 'OTHER' }).success).toBe(false);
    expect(createSuperAdminSchema.safeParse({ email: 'a@b.co', fullName: '' }).success).toBe(false);
  });

  it('console_urlParamsAreParsedNotTrusted', () => {
    expect(consoleShopQuery.parse({ q: ' cafe ', status: 'SUSPENDED', shopType: 'x', page: '2' })).toEqual({
      q: 'cafe',
      status: 'SUSPENDED',
      page: 2,
    });
    expect(consoleShopQuery.parse({ status: "ACTIVE' OR 1=1", page: '-1', q: 'x'.repeat(101) })).toEqual({
      page: 0,
    });
    expect(auditLogQuery.parse({ companyId: '12', action: 'COMPANY_SUSPENDED' })).toEqual({
      companyId: 12,
      action: 'COMPANY_SUSPENDED',
    });
    expect(auditLogQuery.parse({ companyId: '1e3', action: '<script>' })).toEqual({});
  });

  it('customer_oneBoxTakesPhoneOrEmail', () => {
    const base = { password: 'pass1234', displayName: 'มายด์' };
    expect(customerRegisterFormSchema.parse({ ...base, identifier: ' 081-234 5678 ' })).toEqual({
      ...base,
      phone: '0812345678',
    });
    expect(customerRegisterFormSchema.parse({ ...base, identifier: 'a@b.co' })).toEqual({
      ...base,
      email: 'a@b.co',
    });
    const err = (identifier: string) =>
      errorsOf(customerRegisterFormSchema.safeParse({ ...base, identifier }));
    expect(err('')).toEqual(['identifier:validation.required']);
    expect(err('12345')).toEqual(['identifier:validation.pattern.phone']);
    expect(err('a@b')).toEqual(['identifier:validation.email']);
    const emailAsPassword = { identifier: 'a1@b.co.th', password: 'A1@b.co.th', displayName: 'x' };
    expect(errorsOf(customerRegisterFormSchema.safeParse(emailAsPassword))).toEqual([
      'password:error.PASSWORD_POLICY',
    ]);
    expect(customerLoginSchema.parse({ identifier: '081-234-5678', password: 'x' }).identifier).toBe(
      '0812345678',
    );
  });
});

describe('final review: input rules', () => {
  const profile = {
    name: 'ร้าน',
    nameEn: '',
    phone: '',
    address: '',
    taxId: '',
    defaultLocale: 'th',
    slug: 'my-shop',
  };
  const payment = {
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

  it('address_mayHaveLineBreaks_otherFieldsMayNot', () => {
    const address = '1 ถนนสุขุมวิท\r\nแขวงคลองเตย\nกรุงเทพ';
    expect(profileSchema.parse({ ...profile, address }).address).toBe('1 ถนนสุขุมวิท\nแขวงคลองเตย\nกรุงเทพ');
    expect(profileSchema.safeParse({ ...profile, address: 'a\u0000b' }).success).toBe(false);
    expect(profileSchema.safeParse({ ...profile, name: 'a\nb' }).success).toBe(false);
  });

  it('controlCharacter_error_isAKeyTheBackendHasTextFor', () => {
    const issues = profileSchema.safeParse({ ...profile, name: 'a\nb', address: 'a\u0000b' }).error?.issues;
    expect(issues?.map((i) => i.message)).toEqual(['error.VALIDATION', 'error.VALIDATION']);
  });

  it('payment_methodTurnedOff_dropsWhatCannotBeSaved_keepsWhatCan', () => {
    const parsed = paymentSettingsSchema.parse({
      ...payment,
      promptpayId: '12345',
      promptpayAccountName: 'สมชาย',
      bankAccountNo: '1234567890',
    });
    expect(parsed).toMatchObject({
      promptpayId: null,
      promptpayAccountName: 'สมชาย',
      bankAccountNo: '1234567890',
    });
  });
});
