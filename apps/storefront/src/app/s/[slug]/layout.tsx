import '@vendora/ui/fonts.css';
import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { ShopFrame } from '../../../components/shop/ShopFrame';
import { allMessages } from '../../../i18n/messages';
import { prefersDark } from '../../../lib/color-scheme';
import { shopDisplayName } from '../../../lib/shop-name';
import { openShop } from '../../../lib/shop-page';
import '../../globals.css';

type Params = Promise<{ slug: string }>;

export async function generateViewport(): Promise<Viewport> {
  return { themeColor: (await prefersDark()) ? '#111A2E' : '#FFFFFF' };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { shop, locale } = await openShop(params);
  if (!shop) {
    const t = await getTranslations('shop.notFound');
    return { title: t('title'), robots: { index: false } };
  }
  return { title: shopDisplayName(shop, locale) };
}

/** A root layout of its own: <html lang> follows the shop's language, and the colours are the shop's. */
export default async function ShopLayout({ children, params }: { children: ReactNode; params: Params }) {
  // Without a shop the page calls notFound(), and not-found.tsx renders inside this plain frame.
  const { shop, locale } = await openShop(params);
  const dark = await prefersDark();
  const { common, shop: shopMessages } = allMessages[locale];
  return (
    <html lang={locale} className={dark ? 'dark' : undefined}>
      <body>
        <NextIntlClientProvider locale={locale} messages={{ common, shop: shopMessages }}>
          <ShopFrame shop={shop} now={new Date()} dark={dark}>
            {children}
          </ShopFrame>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
