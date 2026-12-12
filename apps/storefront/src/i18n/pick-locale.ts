import { isLocale, type Locale } from '@vendora/i18n';

export const LOCALE_COOKIE = 'NEXT_LOCALE';

/**
 * The visitor's own choice wins everywhere, then the shop's language on a shop page, then Thai.
 * The browser's language is not asked: the pages of Vendora itself start in Thai.
 */
export function pickLocale({ cookie, shopDefault }: { cookie?: string; shopDefault?: Locale }): Locale {
  return isLocale(cookie) ? cookie : (shopDefault ?? 'th');
}
