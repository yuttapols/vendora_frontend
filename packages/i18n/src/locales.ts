export const SUPPORTED_LOCALES = ['th', 'en'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

/** Returns the first candidate whose primary language tag is supported (e.g. `en-US` → `en`). */
export function resolveLocale(candidates: (string | undefined)[], fallback: Locale): Locale {
  for (const candidate of candidates) {
    const primary = candidate?.trim().split(/[-_]/)[0]?.toLowerCase();
    if (isLocale(primary)) return primary;
  }
  return fallback;
}
