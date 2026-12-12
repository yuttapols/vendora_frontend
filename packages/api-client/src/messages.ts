import type { ApiClient, Locale } from './client';

interface Cached {
  etag: string | null;
  messages: Record<string, string>;
}

// Rules that only the forms have (the backend accepts any text), so it has no message for them.
// Catalog and stock ranges have one generic message in the backend ("at most {value}") without the value.
const FORM_ONLY: Record<Locale, Record<string, string>> = {
  th: {
    'validation.pattern.personName': 'ใช้ได้เฉพาะตัวอักษร ไม่มีตัวเลขหรือสัญลักษณ์',
    'validation.pattern.sku': 'ใช้ได้เฉพาะ A–Z, 0–9 และ . _ - ไม่เกิน 40 ตัว',
    'validation.catalog.price': 'กรอกเป็นบาท 0–100,000 ทศนิยมไม่เกิน 2 ตำแหน่ง',
    'validation.catalog.wholeNumber': 'กรอกจำนวนเต็ม 0–100,000',
    'validation.catalog.selectCount': 'กรอกจำนวนเต็ม 0–30',
    'validation.catalog.maxSelect': 'ต้องเลือกได้อย่างน้อย 1 และไม่เกินจำนวนตัวเลือก',
    'validation.catalog.minAboveMax': 'ขั้นต่ำต้องไม่มากกว่าจำนวนที่เลือกได้มากสุด',
    'validation.catalog.options': 'แต่ละกลุ่มมีตัวเลือกได้ 1–30 รายการ',
    'validation.catalog.groups': 'มีกลุ่มตัวเลือกได้ไม่เกิน 20 กลุ่ม',
    'validation.stock.quantity': 'กรอกจำนวนเต็ม 1–100,000',
  },
  en: {
    'validation.pattern.personName': 'Use letters only, no numbers or symbols.',
    'validation.pattern.sku': 'Use A–Z, 0–9 and . _ - only, up to 40 characters.',
    'validation.catalog.price': 'Enter baht from 0 to 100,000 with at most 2 decimals.',
    'validation.catalog.wholeNumber': 'Enter a whole number from 0 to 100,000.',
    'validation.catalog.selectCount': 'Enter a whole number from 0 to 30.',
    'validation.catalog.maxSelect': 'Must be at least 1 and no more than the number of options.',
    'validation.catalog.minAboveMax': 'The minimum cannot be more than the maximum.',
    'validation.catalog.options': 'Each group needs 1–30 options.',
    'validation.catalog.groups': 'A product can have up to 20 option groups.',
    'validation.stock.quantity': 'Enter a whole number from 1 to 100,000.',
  },
};

function browserStorage(): Storage | null {
  return typeof localStorage === 'undefined' ? null : localStorage;
}

// Texts for errors, validation, warnings and success come from the backend (app_messages), cached by ETag.
export function createMessages(api: ApiClient, storage: Storage | null = browserStorage()) {
  const memory = new Map<Locale, Cached>();
  let current: Record<string, string> = FORM_ONLY.th;

  const storageKey = (locale: Locale) => `vendora.messages.${locale}`;

  function read(locale: Locale): Cached | undefined {
    try {
      const raw = storage?.getItem(storageKey(locale));
      return raw ? (JSON.parse(raw) as Cached) : undefined;
    } catch {
      return undefined;
    }
  }

  async function loadMessages(locale: Locale): Promise<Record<string, string>> {
    const cached = memory.get(locale) ?? read(locale);
    const { data, response } = await api.GET('/api/v1/public/messages', {
      params: { query: { locale } },
      headers: cached?.etag ? { 'If-None-Match': cached.etag } : undefined,
    });
    let entry: Cached = cached ?? { etag: null, messages: {} };
    const fresh = data?.data?.messages;
    if (response.status !== 304 && fresh) {
      entry = { etag: response.headers.get('ETag'), messages: fresh };
      storage?.setItem(storageKey(locale), JSON.stringify(entry));
    }
    memory.set(locale, entry);
    current = { ...FORM_ONLY[locale], ...entry.messages };
    return entry.messages;
  }

  // {0} placeholders come from MessageFormat, {max} ones from Bean Validation messages.
  function msg(
    key: string,
    args: readonly (string | number)[] | Record<string, string | number> = [],
  ): string {
    const template = current[key];
    if (template === undefined) {
      return key;
    }
    const values = args as Record<string, string | number | undefined>;
    return template.replace(/\{(\w+)\}/g, (match, name: string) => String(values[name] ?? match));
  }

  return { loadMessages, msg };
}

export type Messages = ReturnType<typeof createMessages>;
