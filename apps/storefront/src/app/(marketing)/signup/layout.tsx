import { getTranslations } from 'next-intl/server';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { LanguageSwitcher } from '../../../components/LanguageSwitcher';

export default async function SignupLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations('common');
  return (
    <>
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
    </>
  );
}
