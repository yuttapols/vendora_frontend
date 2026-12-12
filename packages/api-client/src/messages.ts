import type { ApiClient, Locale } from './client';

interface Cached {
  etag: string | null;
  messages: Record<string, string>;
}

// Rules that only the forms have (the backend accepts any text), so it has no message for them.
const FORM_ONLY: Record<Locale, Record<string, string>> = {
  th: { 'validation.pattern.personName': 'ใช้ได้เฉพาะตัวอักษร ไม่มีตัวเลขหรือสัญลักษณ์' },
  en: { 'validation.pattern.personName': 'Use letters only, no numbers or symbols.' },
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
