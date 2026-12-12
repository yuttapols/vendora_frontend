import { buildPalette, toCssVars } from '@vendora/ui/theme';
import '@vendora/ui/fonts.css';
import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import '../globals.css';

// Landing and signup always wear the Vendora brand (doc 04 §2.1).
const BRAND_STYLE = toCssVars(buildPalette({ preset: 'vendora' }));

export const viewport: Viewport = { themeColor: '#0B1E3F' };

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('landing');
  return { title: t('metaTitle'), description: t('metaDescription') };
}

export default async function MarketingLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const t = await getTranslations('common');
  const { common, signup } = await getMessages();
  return (
    <html lang={locale} style={BRAND_STYLE}>
      <body className="flex min-h-dvh flex-col">
        {/* Only what client components use; the landing copy stays on the server. */}
        <NextIntlClientProvider messages={{ common, signup }}>
          <a
            href="#content"
            className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-surface focus:p-3"
          >
            {t('skipToContent')}
          </a>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
