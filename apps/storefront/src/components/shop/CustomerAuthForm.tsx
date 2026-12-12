'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AuthCard } from './AuthCard';
import { CustomerForgotForm } from './CustomerForgotForm';
import { CustomerLoginForm } from './CustomerLoginForm';
import { CustomerRegisterForm } from './CustomerRegisterForm';

const MODES = ['login', 'register'] as const;

/** One card with two tabs; each tab is its own URL, so the back button and shared links work. */
export function CustomerAuthForm({ slug, mode }: { slug: string; mode: (typeof MODES)[number] }) {
  const t = useTranslations('shop');
  const router = useRouter();
  const [forgot, setForgot] = useState(false);
  const onDone = () => router.push(`/s/${slug}`);

  if (forgot) return <CustomerForgotForm slug={slug} onBack={() => setForgot(false)} />;
  return (
    <AuthCard slug={slug}>
      <h1 className="sr-only">{t(`auth.${mode}`)}</h1>
      <nav aria-label={t('auth.tabs')} className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
        {MODES.map((m) => (
          <Link
            key={m}
            href={`/s/${slug}/${m}`}
            prefetch={false}
            replace
            aria-current={m === mode ? 'page' : undefined}
            className="grid min-h-11 place-items-center rounded-lg px-2 text-sm font-semibold text-muted-foreground aria-[current=page]:bg-surface aria-[current=page]:text-foreground aria-[current=page]:shadow-sm"
          >
            {t(`auth.${m}`)}
          </Link>
        ))}
      </nav>
      {mode === 'login' ? (
        <CustomerLoginForm slug={slug} onDone={onDone} onForgot={() => setForgot(true)} />
      ) : (
        <CustomerRegisterForm slug={slug} onDone={onDone} />
      )}
    </AuthCard>
  );
}
