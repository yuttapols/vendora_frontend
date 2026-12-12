import { ArrowRight, Banknote, QrCode, Store, Ticket } from 'lucide-react';
import type { Viewport } from 'next';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';
import { CardCascade } from '../../components/landing/CardCascade';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import './landing.css';

export const viewport: Viewport = { themeColor: '#0C0B13' };

const FACTS = ['pos', 'types', 'languages'] as const;
const FEATURES = [
  ['table', QrCode],
  ['queue', Ticket],
  ['money', Banknote],
  ['shop', Store],
] as const;
const STEPS = ['step1', 'step2', 'step3'] as const;

const pill =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--l-lime)';
const big = 'min-h-12 px-6 text-base';
const lime = 'bg-(--l-lime) text-(--l-ink) hover:bg-(--l-lime-hover)';

/** "Plain words and *the key ones*": each word lights up as it scrolls in, the key ones in violet. */
function Reveal({ text }: { text: string }) {
  let accent = false;
  return text.split(' ').map((word, i) => {
    if (word.startsWith('*')) accent = true;
    const className = accent ? 'reveal accent' : 'reveal';
    if (word.endsWith('*')) accent = false;
    return (
      <span key={i} className={className} style={{ '--i': i } as React.CSSProperties}>
        {word.replaceAll('*', '')}{' '}
      </span>
    );
  });
}

export default async function LandingPage() {
  const t = await getTranslations('landing');
  const tc = await getTranslations('common');
  const c = await getTranslations('landing.cards');
  const labels = {
    dashboard: c('dashboard'),
    code: c('code'),
    chip: c('chip'),
    cloud: c('cloud'),
    api: c('api'),
    online: c('online'),
  };
  return (
    <div className="landing relative flex-1">
      <CardCascade labels={labels} />

      <header className="fixed inset-x-0 top-0 z-20 bg-(--l-bg)/55 backdrop-blur-lg">
        <div className="mx-auto flex h-18 max-w-7xl items-center gap-2 px-5 md:px-8">
          <Link
            href="/"
            className="flex min-h-11 flex-1 items-center gap-2.5 text-lg font-bold text-(--l-strong)"
          >
            <img src="/vendora-icon.svg" alt="" width={34} height={34} />
            <span className="max-sm:sr-only">{tc('appName')}</span>
          </Link>
          <nav aria-label={t('nav.label')} className="hidden gap-1 text-sm font-medium lg:flex">
            {(['system', 'start'] as const).map((id) => (
              <a
                key={id}
                href={`#${id}`}
                className="inline-flex min-h-11 items-center px-4 hover:text-(--l-strong)"
              >
                {t(`nav.${id}`)}
              </a>
            ))}
          </nav>
          <div className="flex items-center justify-end lg:flex-1">
            <LanguageSwitcher />
            {/* The back office is another app, so a plain link. */}
            <a
              href="/admin/login"
              className="inline-flex min-h-11 shrink-0 items-center px-3 text-sm font-semibold hover:text-(--l-strong)"
            >
              {tc('login')}
            </a>
            <Link href="/signup" className={`${pill} ${lime} ml-1 min-h-11 px-5 text-sm max-md:hidden`}>
              {t('heroCta')}
            </Link>
          </div>
        </div>
      </header>

      <main id="content">
        <section className="wrap grid min-h-svh grid-cols-1 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <div className="relative z-10 flex flex-col justify-center pt-28 lg:py-24">
            <p className="eyebrow">{t('hero.eyebrow')}</p>
            <h1 className="display text-[clamp(3.25rem,7.4vw,6.75rem)]">
              <span className="block">{t('hero.line1')}</span>
              <span className="accent block w-fit">{t('hero.line2')}</span>
            </h1>
            <p className="mt-7 max-w-lg text-lg leading-relaxed">{t('hero.body')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/signup" className={`${pill} ${big} ${lime}`}>
                {t('heroCta')}
                <ArrowRight aria-hidden className="size-4.5" />
              </Link>
              <a
                href="#system"
                className={`${pill} ${big} border border-(--l-line-strong) text-(--l-strong) hover:bg-white/8`}
              >
                {t('hero.more')}
              </a>
            </div>
            <dl aria-label={t('facts.label')} className="mt-12 flex flex-wrap gap-x-10 gap-y-4">
              {FACTS.map((f) => (
                <div key={f}>
                  <dt className="text-sm text-(--l-muted)">{t(`facts.${f}Label`)}</dt>
                  <dd className="mt-0.5 text-2xl font-semibold text-(--l-strong)">{t(`facts.${f}`)}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="slot-room relative max-lg:h-[24rem] lg:-mr-8">
            <div data-cards-slot aria-hidden className="slot absolute inset-0 lg:inset-y-16" />
          </div>
        </section>

        <section
          id="system"
          className="wrap grid grid-cols-1 gap-x-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]"
        >
          <div className="relative z-10 max-lg:row-start-2 lg:pt-[28vh]">
            <p className="eyebrow">{t('system.eyebrow')}</p>
            <h2 className="display text-[clamp(2.5rem,4.6vw,4.25rem)]">
              <Reveal text={t('system.title')} />
            </h2>
            <p className="mt-6 max-w-md text-lg leading-relaxed">{t('system.body')}</p>
          </div>
          <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <div
              data-cards-slot
              aria-hidden
              className="slot h-[21rem] lg:sticky lg:top-0 lg:-mr-12 lg:h-svh"
            />
          </div>
          <ul className="relative z-10 flex flex-col gap-5 pt-10 pb-24 lg:pt-14 lg:pb-[20vh]">
            {FEATURES.map(([key, Icon]) => (
              <li key={key} className="glass flex gap-5 p-6">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-(--l-violet)/60 text-(--l-violet-2)">
                  <Icon aria-hidden className="size-5" />
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-(--l-strong)">{t(`features.${key}.title`)}</h3>
                  <p className="mt-1 leading-relaxed">{t(`features.${key}.body`)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section id="start" className="relative z-10 border-t border-(--l-line) bg-(--l-bg)">
          <div className="wrap py-24 lg:py-32">
            <h2 className="display text-[clamp(2.25rem,4vw,3.5rem)]">{t('bottomTitle')}</h2>
            <p className="mt-4 text-lg">{t('stepsTitle')}</p>
            <ol className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-3">
              {STEPS.map((step, i) => (
                <li key={step} className="border-t border-(--l-line-strong) pt-5">
                  <span aria-hidden className="text-sm font-semibold text-(--l-violet-2)">
                    {i + 1}
                  </span>
                  <h3 className="mt-2 text-lg font-semibold text-(--l-strong)">{t(`${step}.title`)}</h3>
                  <p className="mt-1 leading-relaxed">{t(`${step}.body`)}</p>
                </li>
              ))}
            </ol>
            <Link href="/signup" className={`${pill} ${big} ${lime} mt-12`}>
              {t('heroCta')}
              <ArrowRight aria-hidden className="size-4.5" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-(--l-line) bg-(--l-bg) text-sm">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-6">
          <p className="text-(--l-muted)">
            {t('footer.copyright', { year: String(new Date().getFullYear()) })}
          </p>
          <nav aria-label={t('footer.label')} className="flex flex-wrap gap-x-6">
            <Link href="/signup" className="inline-flex min-h-11 items-center hover:text-(--l-strong)">
              {t('footer.signup')}
            </Link>
            <a href="/admin/login" className="inline-flex min-h-11 items-center hover:text-(--l-strong)">
              {tc('login')}
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
