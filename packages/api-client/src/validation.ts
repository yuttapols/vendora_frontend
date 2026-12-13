import { z } from 'zod';

// One place for input rules. Each rule mirrors the backend DTO (Bean Validation) or business rule,
// and each error is a backend message key, shown with msg() from createMessages.

const REQUIRED = 'validation.required';
const MAX = 'validation.maxLength';
const ONE_OF = 'validation.oneOf';
/** For input that only a tampered or pasted value can produce; the backend has no finer text for it. */
const INVALID = 'error.VALIDATION';
// Control characters (CR, LF, NUL…) never belong in a form field: they enable header and log injection.
// The same set as the backend's \p{Cc} (C0, DEL and C1).
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u001f\u007f-\u009f]/;
// The same list without tab and line feed, for a textarea.
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_IN_TEXTAREA = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/;
const RESERVED_SLUGS = new Set([
  'admin',
  'api',
  'app',
  'console',
  'files',
  's',
  'www',
  'static',
  'assets',
  'login',
  'signup',
  'help',
  'support',
  'vendora',
  'mail',
]);
const SLUG = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Required single-line text: trimmed, no control characters, at most `max` characters. */
export const requiredText = (max: number) =>
  z
    .string()
    .trim()
    .min(1, { error: REQUIRED })
    .max(max, { error: MAX })
    .refine((v) => !CONTROL_CHARS.test(v), { error: INVALID });

/** Optional text: empty input is sent as null, so the backend never sees "" for an unset field. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: MAX })
    .refine((v) => !CONTROL_CHARS.test(v), { error: INVALID })
    .transform((v) => (v === '' ? null : v));

/** Optional text from a textarea: may have line breaks, sent as \n. */
export const optionalMultilineText = (max: number) =>
  z
    .string()
    .transform((v) => v.replace(/\r\n?/g, '\n').trim())
    .pipe(
      z
        .string()
        .max(max, { error: MAX })
        .refine((v) => !CONTROL_CHARS_IN_TEXTAREA.test(v), { error: INVALID }),
    )
    .transform((v) => (v === '' ? null : v));

/**
 * Optional text from a textarea for a field the backend keeps on one line (it refuses every control
 * character, line feed and tab too): line breaks and tabs become one space, so a paste still saves.
 */
export const optionalOneLineText = (max: number) =>
  z
    .string()
    .transform((v) => v.replace(/[ ]*[\t\r\n]+[ ]*/g, ' ').trim())
    .pipe(
      z
        .string()
        .max(max, { error: MAX })
        .refine((v) => !CONTROL_CHARS.test(v), { error: INVALID }),
    )
    .transform((v) => (v === '' ? null : v));

const optionalPattern = (regex: RegExp, key: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === '' || regex.test(v), { error: key })
    .transform((v) => (v === '' ? null : v));

const requiredPattern = (regex: RegExp, key: string) =>
  z.string().trim().min(1, { error: REQUIRED }).regex(regex, { error: key });

export const email = z
  .string()
  .trim()
  .min(1, { error: REQUIRED })
  .max(254, { error: MAX })
  .refine((v) => !CONTROL_CHARS.test(v), { error: 'validation.email' })
  .pipe(z.email({ error: 'validation.email' }));

export const optionalEmail = z.union([z.literal('').transform(() => null), email]);

/** Login fields only check presence; the policy applies to new passwords. */
export const password = z.string().min(1, { error: REQUIRED }).max(200, { error: MAX });

/** BR-U2, part by part: 8–72 characters and at most 72 UTF-8 bytes (bcrypt), a letter and a digit. */
export function passwordRules(value: string) {
  return {
    length: value.length >= 8 && value.length <= 72 && new TextEncoder().encode(value).length <= 72,
    letter: /\p{L}/u.test(value),
    digit: /\p{Nd}/u.test(value),
  };
}

/** All of BR-U2: the rules above, and not the owner's email. */
export function meetsPasswordPolicy(value: string, ownerEmail?: string | null): boolean {
  return (
    Object.values(passwordRules(value)).every(Boolean) &&
    (!ownerEmail || value.toLowerCase() !== ownerEmail.trim().toLowerCase())
  );
}

/** A password being set (signup, reset, invite): BR-U2 policy; the backend also rejects common ones. */
export const newPassword = z
  .string()
  .min(1, { error: REQUIRED })
  .refine((v) => meetsPasswordPolicy(v), { error: 'error.PASSWORD_POLICY' });

/** BR-C1: trimmed and lower-cased before the reserved-word and format checks. */
export const slug = z
  .string()
  .trim()
  .toLowerCase()
  .superRefine((v, ctx) => {
    if (v === '') {
      ctx.addIssue({ code: 'custom', message: REQUIRED });
    } else if (RESERVED_SLUGS.has(v)) {
      ctx.addIssue({ code: 'custom', message: 'error.SLUG_RESERVED' });
    } else if (!SLUG.test(v)) {
      ctx.addIssue({ code: 'custom', message: 'validation.pattern.slug' });
    }
  });

export const phone = requiredPattern(/^0[0-9]{8,9}$/, 'validation.pattern.phone');
export const promptpayId = requiredPattern(/^(0[0-9]{9}|[0-9]{13})$/, 'validation.pattern.promptpay');
export const bankAccountNo = requiredPattern(/^[0-9]{10,15}$/, 'validation.pattern.bankAccount');
export const taxId = requiredPattern(/^[0-9]{13}$/, 'validation.pattern.taxId');
export const hexColor = requiredPattern(/^#[0-9A-Fa-f]{6}$/, 'validation.pattern.hex');

/** Letters of any language, spaces and . - '. The backend takes any text; this rule is the forms' own. */
export const personName = requiredText(120).refine(
  (v) => v === '' || (/^[\p{L}\p{M}\s.'’-]+$/u.test(v) && /\p{L}/u.test(v)),
  { error: 'validation.pattern.personName' },
);
export const shopName = requiredText(120);
export const locale = z.enum(['th', 'en'], { error: ONE_OF });
export const shopType = z.enum(['RETAIL_QUEUE', 'DINE_IN_TABLE'], { error: ONE_OF });
export const themePreset = z.enum(['vendora', 'sunset', 'ocean', 'berry', 'forest', 'plum', 'charcoal'], {
  error: ONE_OF,
});

// Every new password is checked against the email of its owner (BR-U2); newPassword has checked the rest.
function passwordNotEmail<T extends { email: string; password: string }>(value: T, ctx: z.RefinementCtx) {
  if (meetsPasswordPolicy(value.password) && !meetsPasswordPolicy(value.password, value.email)) {
    ctx.addIssue({ code: 'custom', path: ['password'], message: 'error.PASSWORD_POLICY' });
  }
}

export const loginSchema = z.object({ email, password });

export const signupSchema = z
  .object({
    email,
    password: newPassword,
    fullName: personName,
    shopName,
    slug,
    shopType,
    locale,
  })
  .superRefine(passwordNotEmail);

export const forgotPasswordSchema = z.object({ email });
export const resetPasswordSchema = z.object({ token: requiredText(200), newPassword });
/** Form part of reset: the token comes from the link, not from an input. */
export const resetPasswordFormSchema = z.object({ newPassword });
export const acceptInviteFormSchema = z.object({ fullName: personName, password: newPassword });
export const changePasswordSchema = z.object({ currentPassword: password, newPassword });

export const profileSchema = z.object({
  name: shopName,
  nameEn: optionalText(120),
  phone: optionalPattern(/^0[0-9]{8,9}$/, 'validation.pattern.phone'),
  address: optionalMultilineText(500),
  taxId: optionalPattern(/^[0-9]{13}$/, 'validation.pattern.taxId'),
  defaultLocale: locale,
  slug,
});

export const themeSchema = z.object({
  preset: themePreset,
  primaryHex: optionalPattern(/^#[0-9A-Fa-f]{6}$/, 'validation.pattern.hex'),
});

const PAYMENT_DETAILS = {
  promptpayId: optionalPattern(/^(0[0-9]{9}|[0-9]{13})$/, 'validation.pattern.promptpay'),
  promptpayAccountName: optionalText(120),
  bankCode: optionalText(10),
  bankName: optionalText(100),
  bankAccountName: optionalText(120),
  bankAccountNo: optionalPattern(/^[0-9]{10,15}$/, 'validation.pattern.bankAccount'),
};

/**
 * BR-C7: an enabled method must carry its details. The fields of a method that is off are hidden, so a
 * half-typed value there is dropped instead of blocking the save with an error nobody can see.
 */
export const paymentSettingsSchema = z
  .object({
    cashEnabled: z.boolean(),
    promptpayEnabled: z.boolean(),
    promptpayId: z.string(),
    promptpayAccountName: z.string(),
    bankTransferEnabled: z.boolean(),
    bankCode: z.string(),
    bankName: z.string(),
    bankAccountName: z.string(),
    bankAccountNo: z.string(),
    slipUploadEnabled: z.boolean(),
  })
  .transform((v, ctx) => {
    const detail = (field: keyof typeof PAYMENT_DETAILS, enabled: boolean, required = false) => {
      const parsed = PAYMENT_DETAILS[field].safeParse(v[field]);
      const message = !parsed.success
        ? (parsed.error.issues[0]?.message ?? INVALID)
        : required && parsed.data === null
          ? REQUIRED
          : null;
      if (enabled && message) ctx.addIssue({ code: 'custom', path: [field], message });
      return parsed.data ?? null;
    };
    const { promptpayEnabled, bankTransferEnabled } = v;
    // The bank is picked from one list, named bankCode in the form, so that is where its error belongs.
    const bankName = () => {
      const name = detail('bankName', bankTransferEnabled);
      if (bankTransferEnabled && name === null) {
        ctx.addIssue({ code: 'custom', path: ['bankCode'], message: REQUIRED });
      }
      return name;
    };
    return {
      ...v,
      promptpayId: detail('promptpayId', promptpayEnabled, true),
      promptpayAccountName: detail('promptpayAccountName', promptpayEnabled),
      bankCode: detail('bankCode', bankTransferEnabled),
      bankName: bankName(),
      bankAccountName: detail('bankAccountName', bankTransferEnabled, true),
      bankAccountNo: detail('bankAccountNo', bankTransferEnabled, true),
    };
  });

const time = z.string().regex(TIME, { error: INVALID }).nullable();

export const businessHourSchema = z
  .object({ dayOfWeek: z.number().int().min(1).max(7), closed: z.boolean(), open: time, close: time })
  .superRefine((v, ctx) => {
    if (v.closed) {
      return;
    }
    if (v.open === null || v.close === null) {
      ctx.addIssue({ code: 'custom', path: [v.open === null ? 'open' : 'close'], message: REQUIRED });
    } else if (v.open === v.close) {
      ctx.addIssue({ code: 'custom', path: ['close'], message: 'validation.businessHours.sameTime' });
    }
  });

/** All 7 days, one entry each. close < open means the shop closes after midnight. */
export const businessHoursSchema = z.array(businessHourSchema).superRefine((days, ctx) => {
  const distinct = new Set(days.map((d) => d.dayOfWeek));
  if (days.length !== 7 || distinct.size !== 7) {
    ctx.addIssue({ code: 'custom', message: 'validation.businessHours.sevenDays' });
  }
});

export const staffRole = z.enum(['ADMIN_COMPANY', 'EMPLOYEE'], { error: ONE_OF });
export const inviteStaffSchema = z.object({ email, fullName: personName, role: staffRole });

/** BR-U5: a phone or an email, plus a password and a display name. */
export const customerRegisterSchema = z
  .object({
    phone: optionalPattern(/^0[0-9]{8,9}$/, 'validation.pattern.phone').optional(),
    email: optionalEmail.optional(),
    password: newPassword,
    displayName: requiredText(60),
  })
  .superRefine((v, ctx) => {
    if (!v.phone && !v.email) {
      ctx.addIssue({ code: 'custom', path: ['phone'], message: REQUIRED });
    }
  });

const PHONE_LIKE = /^[\d\s-]+$/;
const digitsOnly = (v: string) => (PHONE_LIKE.test(v) ? v.replace(/[\s-]/g, '') : v);

/** The single "phone or email" box: "081-234 5678" is sent as plain digits. */
const phoneOrEmail = requiredText(254).transform((value, ctx): { phone: string } | { email: string } => {
  const isEmail = /[^\d\s+-]/.test(value);
  const parsed = (isEmail ? email : phone).safeParse(digitsOnly(value));
  if (!parsed.success) {
    ctx.addIssue({ code: 'custom', message: parsed.error.issues[0]?.message ?? INVALID });
    return z.NEVER;
  }
  return isEmail ? { email: parsed.data } : { phone: parsed.data };
});

/** Register form with one identifier box; the output is the CustomerRegisterRequest body. */
export const customerRegisterFormSchema = z
  .object({ identifier: phoneOrEmail, password: newPassword, displayName: requiredText(60) })
  .transform(({ identifier, ...rest }, ctx) => {
    if ('email' in identifier && !meetsPasswordPolicy(rest.password, identifier.email)) {
      ctx.addIssue({ code: 'custom', path: ['password'], message: 'error.PASSWORD_POLICY' });
    }
    return { ...rest, ...identifier };
  });

export const customerLoginSchema = z.object({
  identifier: requiredText(254).transform(digitsOnly),
  password,
});

/** Console (SUPER_ADMIN), matching ConsoleCreateCompanyRequest / SuspendRequest / CreateSuperAdminRequest. */
export const suspendCompanySchema = z.object({ reason: requiredText(300) });
export const consoleCreateCompanySchema = z.object({
  shopName,
  slug,
  shopType,
  locale,
  ownerEmail: email,
  ownerFullName: personName,
});
export const createSuperAdminSchema = z.object({ email, fullName: personName });

export const companyStatus = z.enum(['PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED'], { error: ONE_OF });

/** Parses each URL search param on its own: a bad value is dropped, never sent to the API. */
function urlQuery<T extends Record<string, z.ZodType>>(shape: T) {
  const lenient = Object.fromEntries(
    Object.entries(shape).map(([k, v]) => [k, v.optional().catch(undefined)]),
  ) as { [K in keyof T]: z.ZodCatch<z.ZodOptional<T[K]>> };
  return z
    .object(lenient)
    .transform(
      (v) =>
        Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined && x !== '')) as Partial<
          z.output<z.ZodObject<T>>
        >,
    );
}

const pageNumber = z
  .string()
  .regex(/^[0-9]{1,6}$/)
  .transform(Number);
const idParam = z
  .string()
  .regex(/^[1-9][0-9]{0,17}$/)
  .transform(Number);

export const consoleShopQuery = urlQuery({
  q: z
    .string()
    .trim()
    .max(100)
    .refine((v) => !CONTROL_CHARS.test(v)),
  status: companyStatus,
  shopType,
  page: pageNumber,
}).transform((v) => ({ ...v, page: v.page ?? 0 }));

export const auditLogQuery = urlQuery({
  companyId: idParam,
  action: z.string().regex(/^[A-Z][A-Z_]{0,49}$/),
});

// ---- Iteration 2: catalog and stock (backend design §2.1–2.4) ----

const SKU = /^[A-Za-z0-9._-]{1,40}$/;
const MONEY = /^[0-9]{1,6}(\.[0-9]{1,2})?$/;
const WHOLE = /^[0-9]{1,6}$/;
const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
/** Price and option delta: 0–10,000,000 satang (BR-P1, BR-P4). */
const MAX_SATANG = 10_000_000;
const MAX_STOCK_STEP = 100_000;

/** Baht as typed ("1,250.5") to satang, or null when it is not 0–100,000.00 with at most 2 decimals. */
export function moneyToSatang(value: string): number | null {
  const v = value.trim().replace(/,/g, '');
  if (!MONEY.test(v)) return null;
  const [baht = '0', fraction = ''] = v.split('.');
  const satang = Number(baht) * 100 + Number(fraction.padEnd(2, '0'));
  return satang <= MAX_SATANG ? satang : null;
}

const money = z.string().transform((v, ctx) => {
  const satang = moneyToSatang(v);
  if (satang === null) {
    ctx.addIssue({ code: 'custom', message: 'validation.catalog.price' });
    return z.NEVER;
  }
  return satang;
});

/** A whole number 0–max typed in a text box. */
const wholeNumber = (max: number, key = 'validation.catalog.wholeNumber') =>
  z.string().transform((v, ctx) => {
    const n = WHOLE.test(v.trim()) ? Number(v.trim()) : NaN;
    if (!(n <= max)) {
      ctx.addIssue({ code: 'custom', message: key });
      return z.NEVER;
    }
    return n;
  });

const entityId = z.number().int().positive().optional();

export const categorySchema = z.object({
  name: requiredText(60),
  nameEn: optionalText(60),
  active: z.boolean(),
});

export const optionSchema = z
  .object({
    id: entityId,
    name: requiredText(60),
    nameEn: optionalText(60),
    price: money,
    available: z.boolean(),
  })
  .transform(({ price, id, ...rest }) => ({
    ...(id ? { id } : {}),
    ...rest,
    priceDeltaSatang: price,
  }));

/**
 * BR-P3: 0 ≤ min ≤ max, 1 ≤ max ≤ number of options; 1–30 options a group (Q11, Q12). The checks, their
 * order and the message keys are those of the backend (OptionGroupService.validate).
 */
export const optionGroupSchema = z
  .object({
    id: entityId,
    name: requiredText(60),
    nameEn: optionalText(60),
    minSelect: wholeNumber(30, 'validation.catalog.selectCount'),
    maxSelect: wholeNumber(30, 'validation.catalog.maxSelectCount').refine((n) => n >= 1, {
      error: 'validation.catalog.maxSelectCount',
    }),
    options: z.array(optionSchema).min(1, { error: 'validation.catalog.options' }).max(30, {
      error: 'validation.catalog.options',
    }),
  })
  .superRefine((g, ctx) => {
    if (g.minSelect > g.maxSelect) {
      ctx.addIssue({ code: 'custom', path: ['minSelect'], message: 'validation.option.minAboveMax' });
    } else if (g.options.length > 0 && g.maxSelect > g.options.length) {
      ctx.addIssue({ code: 'custom', path: ['maxSelect'], message: 'validation.option.maxAboveOptions' });
    }
  })
  .transform(({ id, ...rest }) => ({ ...(id ? { id } : {}), ...rest }));

/** At most 20 groups a product; their order is the order shown to customers. */
export const optionGroupsSchema = z.array(optionGroupSchema).max(20, { error: 'validation.catalog.groups' });

/** The product form; the output is the POST body (PUT adds `version` and leaves optionGroups out). */
export const productFormSchema = z
  .object({
    categoryId: z.string().regex(/^[1-9][0-9]{0,17}$/, { error: REQUIRED }),
    name: requiredText(100),
    nameEn: optionalText(100),
    sku: optionalPattern(SKU, 'validation.pattern.sku'),
    price: money,
    sortOrder: wholeNumber(100_000),
    available: z.boolean(),
    // The backend refuses line breaks here (no control characters, design ITER2 §2).
    description: optionalOneLineText(500),
    descriptionEn: optionalOneLineText(500),
    trackStock: z.boolean(),
    lowStockThreshold: wholeNumber(100_000),
    optionGroups: optionGroupsSchema,
  })
  .transform(({ categoryId, price, ...rest }) => ({
    categoryId: Number(categoryId),
    ...rest,
    priceSatang: price,
  }));

/** RESTOCK adds 1–100,000; ADJUST adds or takes 1–100,000 and needs a reason (BR-S6). */
export const stockAdjustSchema = z
  .object({
    type: z.enum(['RESTOCK', 'ADJUST'], { error: ONE_OF }),
    direction: z.enum(['IN', 'OUT'], { error: ONE_OF }),
    amount: z.string(),
    note: optionalText(200),
  })
  .transform((v, ctx) => {
    const amount = WHOLE.test(v.amount.trim()) ? Number(v.amount.trim()) : 0;
    if (amount < 1 || amount > MAX_STOCK_STEP) {
      ctx.addIssue({ code: 'custom', path: ['amount'], message: 'validation.stock.quantity' });
    }
    if (v.type === 'ADJUST' && v.note === null) {
      ctx.addIssue({ code: 'custom', path: ['note'], message: REQUIRED });
    }
    const quantity = v.type === 'ADJUST' && v.direction === 'OUT' ? -amount : amount;
    return { type: v.type, quantity, note: v.note };
  });

const searchText = z
  .string()
  .trim()
  .max(100)
  .refine((v) => !CONTROL_CHARS.test(v));
const flag = z.enum(['true', 'false']).transform((v) => v === 'true');

export const productListQuery = urlQuery({
  q: searchText,
  categoryId: idParam,
  available: flag,
  lowStock: flag,
  page: pageNumber,
}).transform((v) => ({ ...v, page: v.page ?? 0 }));

export const stockListQuery = urlQuery({ q: searchText, lowOnly: flag, page: pageNumber }).transform((v) => ({
  ...v,
  page: v.page ?? 0,
}));

export const stockReason = z.enum(['ORDER_ACCEPTED', 'ORDER_CANCELLED', 'RESTOCK', 'ADJUST'], {
  error: ONE_OF,
});

/** Dates are the shop's calendar days; a `to` before `from` is dropped, as the backend refuses it. */
export const stockMovementQuery = urlQuery({
  productId: idParam,
  reason: stockReason,
  from: z.string().regex(DATE),
  to: z.string().regex(DATE),
}).transform(({ to, ...v }) => (to && (!v.from || v.from <= to) ? { ...v, to } : v));

const PRODUCT_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
/** BR-P6: the original may be up to 5 MB (backend vendora.images.product-max-bytes). */
export const PRODUCT_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

/**
 * Pre-check of a product picture before it is sent (doc 08 §10). The backend decides by magic bytes; this
 * only spares a pointless upload. Returns a backend message key, or null when the file may go.
 */
export function productImageProblem(file: File): string | null {
  if (!PRODUCT_IMAGE_TYPES.has(file.type)) return 'error.UNSUPPORTED_FILE_TYPE';
  if (file.size > PRODUCT_IMAGE_MAX_BYTES) return 'error.FILE_TOO_LARGE';
  return null;
}
