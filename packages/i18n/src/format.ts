import type { Locale } from './locales';

const INTL_LOCALE: Record<Locale, string> = { th: 'th-TH-u-ca-buddhist', en: 'en-US' };
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;

const moneyFormatters = new Map<Locale, Intl.NumberFormat>();

/** Money arrives as integer satang (doc 06); 128000 → ฿1,280.00 */
export function formatMoney(satang: number, locale: Locale): string {
  if (!Number.isSafeInteger(satang)) throw new RangeError(`satang must be an integer: ${satang}`);
  let fmt = moneyFormatters.get(locale);
  if (!fmt) {
    fmt = new Intl.NumberFormat(locale === 'th' ? 'th-TH' : 'en-US', {
      style: 'currency',
      currency: 'THB',
      currencyDisplay: 'narrowSymbol',
    });
    moneyFormatters.set(locale, fmt);
  }
  return fmt.format(satang / 100);
}

/**
 * Date-only values (`yyyy-MM-dd`) are calendar dates and are shown as-is;
 * instants are shown in the shop's time zone. Thai uses the Buddhist year.
 */
export function formatDate(iso: string, locale: Locale, timeZone: string): string {
  const dateOnly = DATE_ONLY.test(iso);
  const date = new Date(dateOnly ? `${iso}T00:00:00Z` : iso);
  if (Number.isNaN(date.getTime())) throw new RangeError(`invalid date: ${iso}`);
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    dateStyle: 'medium',
    timeZone: dateOnly ? 'UTC' : timeZone,
  }).format(date);
}

/** An instant with its clock time, for logs: 24-hour in Thai, 12-hour in English. */
export function formatDateTime(iso: string, locale: Locale, timeZone: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) throw new RangeError(`invalid date: ${iso}`);
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  }).format(date);
}

/** `HH:mm` (business hours) → 24-hour in Thai, 12-hour in English. */
export function formatTime(hhmm: string, locale: Locale): string {
  const m = HHMM.exec(hhmm);
  if (!m) throw new RangeError(`invalid time: ${hhmm}`);
  const date = new Date(Date.UTC(2026, 0, 5, Number(m[1]), Number(m[2])));
  return new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-US', {
    hour: locale === 'th' ? '2-digit' : 'numeric',
    minute: '2-digit',
    hourCycle: locale === 'th' ? 'h23' : 'h12',
    timeZone: 'UTC',
  }).format(date);
}

export type IsoDay = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** ISO weekday (1 = Monday … 7 = Sunday). */
export function dayName(isoDay: IsoDay, locale: Locale): string {
  if (!Number.isInteger(isoDay) || isoDay < 1 || isoDay > 7) throw new RangeError(`invalid day: ${isoDay}`);
  // 2026-01-05 is a Monday
  const date = new Date(Date.UTC(2026, 0, 4 + isoDay));
  return new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-US', {
    weekday: 'long',
    timeZone: 'UTC',
  }).format(date);
}
