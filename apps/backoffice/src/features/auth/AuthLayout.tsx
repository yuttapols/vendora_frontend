import { Card } from '@vendora/ui';
import type { Locale } from '@vendora/i18n';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { chooseLocale, currentLocale } from '../../lib/i18n';

/** Centered card on a soft background; works from 360px phones up (doc 04 §5). */
export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const other: Locale = currentLocale() === 'th' ? 'en' : 'th';
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="flex items-center justify-between px-4 py-3 sm:px-6">
        <span className="flex items-center gap-2 font-semibold text-foreground">
          <span className="grid size-9 place-items-center rounded-xl bg-brand-navy text-white">V</span>
          {t('appName')}
        </span>
        <button
          type="button"
          lang={other}
          title={t('language.label')}
          onClick={() => chooseLocale(other)}
          className="min-h-11 rounded-lg px-3 text-sm font-medium text-foreground hover:bg-muted"
        >
          {t(`language.${other}`)}
        </button>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pb-10 pt-4 sm:items-center">
        <Card className="w-full max-w-md p-6 sm:p-8">
          <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
          <div className="mt-6">{children}</div>
        </Card>
      </main>
    </div>
  );
}

export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
    >
      {children}
    </div>
  );
}
