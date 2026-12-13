import { ApiError, unwrap, type ApiClient, type Menu, type MenuCategory } from '@vendora/api-client';
import type { Locale } from '@vendora/i18n';
import { shopSlug } from './shop-slug';

export type MenuResult =
  | { state: 'ok'; menu: Menu }
  /** 403 ER-002-004: the shop was suspended (Q1). */
  | { state: 'suspended' }
  /** 404: no such shop, or not published yet (Q1). */
  | { state: 'notFound' }
  /** Anything else (429, 5xx, network): the rest of the page still shows. */
  | { state: 'unavailable' };

/**
 * The public menu in the page's language. `no-store`: every view asks the API (its Redis cache carries
 * the load), so a change in the back office shows on the next view, well within 5 seconds (design C3).
 */
export async function fetchMenu(api: ApiClient, rawSlug: string, locale: Locale): Promise<MenuResult> {
  const slug = shopSlug(rawSlug);
  if (!slug) return { state: 'notFound' };
  try {
    const menu = unwrap(
      await api.GET('/api/v1/public/shops/{slug}/menu', {
        params: { path: { slug }, query: { locale } },
        cache: 'no-store',
      }),
    );
    return menu ? { state: 'ok', menu } : { state: 'unavailable' };
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) return { state: 'suspended' };
    if (error instanceof ApiError && error.status === 404) return { state: 'notFound' };
    return { state: 'unavailable' };
  }
}

/** The backend leaves empty categories out already (Q3); this keeps it so if one slips through. */
export function visibleCategories(menu: Menu): MenuCategory[] {
  return (menu.categories ?? []).filter((c) => c.products?.length > 0);
}

/** Picture URLs come from data: only https is ever put in an <img>. */
export function httpsImage(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

/** Satang to "฿65" / "฿50.50"; decimals only when there are satang. */
export function formatBaht(satang: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'th-TH', {
    style: 'currency',
    currency: 'THB',
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: satang % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(satang / 100);
}
