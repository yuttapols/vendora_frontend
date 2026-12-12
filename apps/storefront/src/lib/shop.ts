import { ApiError, unwrap, type ApiClient, type components } from '@vendora/api-client';
import { isLocale, type Locale } from '@vendora/i18n';
import { shopSlug } from './shop-slug';

export type PublicShop = components['schemas']['PublicShopDto'];

/** Null when there is no such shop or it is not published; any other failure throws. */
export async function fetchShop(api: ApiClient, rawSlug: string): Promise<PublicShop | null> {
  const slug = shopSlug(rawSlug);
  if (!slug) return null;
  try {
    return unwrap(await api.GET('/api/v1/public/shops/{slug}', { params: { path: { slug } } })) ?? null;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** The shop's own language, or undefined without a shop. */
export function shopLocale(shop: PublicShop | null): Locale | undefined {
  if (!shop) return undefined;
  return isLocale(shop.defaultLocale) ? shop.defaultLocale : 'th';
}
