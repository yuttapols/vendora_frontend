import { buildPalette, toCssVars } from '@vendora/ui/theme';
import '@vendora/ui/fonts.css';
import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages, getTranslations } from 'next-intl/server';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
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
            className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-surface focus:p-3"
          >
            {t('skipToContent')}
          </a>
          <header className="border-b border-border bg-surface">
            <div className="mx-auto flex min-h-16 max-w-6xl items-center gap-1 px-4">
              <Link href="/" className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-lg font-bold">
                <span
                  aria-hidden
                  className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-navy text-base text-white"
                >
                  {t('appName').charAt(0)}
                </span>
                {t('appName')}
              </Link>
              <LanguageSwitcher />
              {/* The back office is another app, so a plain link. */}
              <a
                href="/admin/login"
                className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-2 text-sm font-semibold hover:bg-muted sm:px-4"
              >
                {t('login')}
              </a>
            </div>
          </header>
          <main id="content" className="flex-1">
            {children}
          </main>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
