'use client';

import { buttonVariants } from '@vendora/ui/button';
import { Flag } from '@vendora/ui/flag';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { LOCALE_COOKIE } from '../i18n/pick-locale';

const ONE_YEAR = 60 * 60 * 24 * 365;

/** Remembers the visitor's choice for every shop (NEXT_LOCALE), then re-renders the page in it. */
export function LanguageSwitcher() {
  const t = useTranslations('common');
  const router = useRouter();
  const next = useLocale() === 'th' ? 'en' : 'th';
  return (
    <button
      type="button"
      lang={next}
      title={t('switchLanguage')}
      className={buttonVariants({ variant: 'ghost', className: 'shrink-0 px-2 sm:px-4' })}
      onClick={() => {
        document.cookie = `${LOCALE_COOKIE}=${next}; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax`;
        router.refresh();
      }}
    >
      <Flag locale={next} />
      {t('otherLanguage')}
    </button>
  );
}
