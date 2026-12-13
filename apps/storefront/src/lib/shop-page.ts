import 'server-only';
import type { Locale } from '@vendora/i18n';
import { setRequestLocale } from 'next-intl/server';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { LOCALE_COOKIE, pickLocale } from '../i18n/pick-locale';
import { serverApi } from './server-api';
import { fetchMenu, type MenuResult } from './menu';
import { fetchShop, shopLocale, type PublicShop } from './shop';

/** One API call per page view, shared by the layout, the metadata and the page. */
export const getShop = cache(async (slug: string) => fetchShop(await serverApi('th'), slug));

/** The shop and the language to show it in; also makes that language the one translations use. */
export async function openShop(
  params: Promise<{ slug: string }>,
): Promise<{ shop: PublicShop | null; locale: Locale }> {
  const shop = await getShop((await params).slug);
  const locale = pickLocale({
    cookie: (await cookies()).get(LOCALE_COOKIE)?.value,
    shopDefault: shopLocale(shop),
  });
  setRequestLocale(locale);
  return { shop, locale };
}

/** For pages: a shop that does not exist or is not published shows the same "not found" page. */
export async function requireShop(params: Promise<{ slug: string }>): Promise<PublicShop & { slug: string }> {
  const { shop } = await openShop(params);
  if (!shop?.slug) notFound();
  return { ...shop, slug: shop.slug };
}

/**
 * The shop's menu in the page's language, or null for a suspended shop (its page shows only the closed
 * message, so the menu is not asked for). A menu that answers 404 shows the "not found" page like the shop.
 */
export async function shopMenu(
  shop: PublicShop & { slug: string },
  locale: Locale,
): Promise<MenuResult | null> {
  if (shop.closedReason === 'SUSPENDED') return null;
  const menu = await fetchMenu(await serverApi(locale), shop.slug, locale);
  if (menu.state === 'notFound') notFound();
  return menu;
}
