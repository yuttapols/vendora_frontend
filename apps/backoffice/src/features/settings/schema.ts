import { validation, type components } from '@vendora/api-client';
import type { z } from 'zod';

export type Profile = components['schemas']['ProfileDto'];
export type PaymentSettings = components['schemas']['PaymentSettingsDto'];
export type Theme = components['schemas']['ThemeDto'];

/** One day of the week (ISO 1 = Monday); times are HH:mm, null when closed. */
export interface BusinessHour {
  dayOfWeek: number;
  closed: boolean;
  open: string | null;
  close: string | null;
}

export const profileFormSchema = validation.profileSchema;
export const paymentFormSchema = validation.paymentSettingsSchema;
export const themeFormSchema = validation.themeSchema;
export const businessHourSchema = validation.businessHourSchema;
export const businessHoursSchema = validation.businessHoursSchema;

export type ProfileFormInput = z.input<typeof profileFormSchema>;
export type ProfileFormOutput = z.output<typeof profileFormSchema>;
export type PaymentFormInput = z.input<typeof paymentFormSchema>;
export type PaymentFormOutput = z.output<typeof paymentFormSchema>;

/** Close earlier than open means the shop closes after midnight (BR-C5). */
export function isOvernight(h: Pick<BusinessHour, 'closed' | 'open' | 'close'>): boolean {
  return !h.closed && !!h.open && !!h.close && h.close < h.open;
}

const LOGO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const LOGO_MAX_BYTES = 2 * 1024 * 1024;

/** Client-side pre-check (doc 08 §10); the backend re-checks magic bytes and size. Returns a message key or null. */
export function checkLogoFile(file: File): string | null {
  if (!LOGO_TYPES.has(file.type)) return 'error.UNSUPPORTED_FILE_TYPE';
  if (file.size > LOGO_MAX_BYTES) return 'error.FILE_TOO_LARGE';
  return null;
}

/** Normalizes what the API returns ("10:00" or "10:00:00") and fills missing days as closed. */
export function toWeek(days: readonly components['schemas']['BusinessHourDto'][]): BusinessHour[] {
  const hhmm = (t?: string) => (t ? t.slice(0, 5) : null);
  return [1, 2, 3, 4, 5, 6, 7].map((dayOfWeek) => {
    const d = days.find((x) => x.dayOfWeek === dayOfWeek);
    return d
      ? {
          dayOfWeek,
          closed: !!d.closed,
          open: d.closed ? null : hhmm(d.open),
          close: d.closed ? null : hhmm(d.close),
        }
      : { dayOfWeek, closed: true, open: null, close: null };
  });
}
