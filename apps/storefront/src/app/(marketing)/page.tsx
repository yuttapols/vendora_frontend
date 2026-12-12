import { buttonVariants } from '@vendora/ui/button';
import { Clock, QrCode, Ticket } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';

const STEPS = ['step1', 'step2', 'step3'] as const;

export default async function LandingPage() {
  const t = await getTranslations('landing');
  return (
    <>
      <section className="bg-linear-135 from-brand-blue to-[#0f766e] text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-5 px-4 py-16 sm:py-24">
          <h1 className="max-w-2xl text-4xl font-bold leading-tight text-balance sm:text-5xl sm:leading-tight">
            {t('heroTitle')}
          </h1>
          <p className="max-w-xl text-lg leading-relaxed">{t('heroBody')}</p>
          <Link
            href="/signup"
            className={buttonVariants({ variant: 'navy', className: 'min-h-12 px-6 text-base' })}
          >
            {t('heroCta')}
          </Link>
        </div>
      </section>

      <section className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-14">
        <h2 className="text-2xl font-bold">{t('typesTitle')}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <article className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-6">
            <Ticket aria-hidden className="size-8 text-primary-readable" />
            <h3 className="text-xl font-semibold">{t('typeA.title')}</h3>
            <p className="leading-relaxed text-muted-foreground">{t('typeA.body')}</p>
          </article>
          <article className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-6">
            <QrCode aria-hidden className="size-8 text-primary-readable" />
            <h3 className="text-xl font-semibold">{t('typeB.title')}</h3>
            <p className="leading-relaxed text-muted-foreground">{t('typeB.body')}</p>
          </article>
        </div>
      </section>

      <section className="border-y border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-14">
          <h2 className="text-2xl font-bold">{t('stepsTitle')}</h2>
          <ol className="grid gap-6 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step} className="flex gap-4">
                <span
                  aria-hidden
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-100 font-bold text-primary-800"
                >
                  {i + 1}
                </span>
                <div className="flex flex-col gap-1">
                  <h3 className="font-semibold">{t(`${step}.title`)}</h3>
                  <p className="leading-relaxed text-muted-foreground">{t(`${step}.body`)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-14">
        <h2 className="text-2xl font-bold">{t('paymentsTitle')}</h2>
        <p className="max-w-2xl leading-relaxed text-muted-foreground">{t('paymentsBody')}</p>
      </section>

      <section className="bg-brand-navy text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-12 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="flex items-center gap-3 text-2xl font-bold">
            <Clock aria-hidden className="size-7" />
            {t('bottomTitle')}
          </h2>
          <Link href="/signup" className={buttonVariants({ className: 'min-h-12 px-6 text-base' })}>
            {t('heroCta')}
          </Link>
        </div>
      </section>
    </>
  );
}
