import 'server-only';
import type { Locale } from '@vendora/i18n';
import { setRequestLocale } from 'next-intl/server';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { LOCALE_COOKIE, pickLocale } from '../i18n/pick-locale';
import { serverApi } from './server-api';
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
    acceptLanguage: (await headers()).get('accept-language') ?? undefined,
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
