import type { Locale } from '@vendora/i18n';
import type { PublicShop } from './shop';

/** The English name is optional; the Thai one always exists. */
export function shopDisplayName(shop: PublicShop, locale: Locale): string {
  return (locale === 'en' && shop.nameEn) || (shop.name ?? '');
}
