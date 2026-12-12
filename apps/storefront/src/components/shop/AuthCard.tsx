import { useTranslations } from 'next-intl';
import Link from 'next/link';
import type { ReactNode } from 'react';

export function AuthCard({ slug, children }: { slug: string; children: ReactNode }) {
  const t = useTranslations('shop');
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-6 sm:py-12">
      <div className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-5 sm:p-8">
        {children}
      </div>
      <Link
        href={`/s/${slug}`}
        prefetch={false}
        className="inline-flex min-h-11 items-center self-center px-2 text-sm font-semibold text-primary-readable hover:underline"
      >
        {t('auth.backToShop')}
      </Link>
    </div>
  );
}

export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-lg bg-danger/10 p-3 text-sm text-danger">
      {children}
    </p>
  );
}
