import { getTranslations } from 'next-intl/server';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { prefersDark } from '../lib/color-scheme';
import { ColorSchemeSwitcher } from './ColorSchemeSwitcher';
import { LanguageSwitcher } from './LanguageSwitcher';

/** Top of Vendora's own pages: logo, colours, language, log in. The landing page adds its menu and main button. */
export async function SiteHeader({
  nav,
  action,
  className,
}: {
  nav?: ReactNode;
  action?: ReactNode;
  className: string;
}) {
  const t = await getTranslations('common');
  return (
    <header className={`inset-x-0 top-0 z-20 ${className}`}>
      <div className="mx-auto flex h-18 max-w-7xl items-center gap-2 px-5 md:px-8">
        <Link
          href="/"
          className="flex min-h-11 flex-1 items-center gap-2.5 text-lg font-bold text-foreground"
        >
          <img src="/vendora-icon.svg" alt="" width={34} height={34} />
          <span className="max-sm:sr-only">{t('appName')}</span>
        </Link>
        {nav}
        <div className={`flex items-center justify-end ${nav ? 'lg:flex-1' : ''}`}>
          <ColorSchemeSwitcher initiallyDark={await prefersDark()} />
          <LanguageSwitcher />
          {/* The back office is another app, so a plain link. */}
          <a
            href="/admin/login"
            className="inline-flex min-h-11 shrink-0 items-center px-3 text-sm font-semibold hover:text-foreground"
          >
            {t('login')}
          </a>
          {action}
        </div>
      </div>
    </header>
  );
}
