'use client';

import { useSyncExternalStore } from 'react';
import { LOCALE_COOKIE } from '../i18n/pick-locale';
import en from '../../messages/en/common.json';
import th from '../../messages/th/common.json';
import './globals.css';

const noSubscription = () => () => {};
const readLocale = () => (document.cookie.includes(`${LOCALE_COOKIE}=en`) ? 'en' : 'th');

/** Shown when a page cannot be built at all, e.g. the API is down; it stands in for the root layout. */
export default function GlobalError() {
  const locale = useSyncExternalStore(noSubscription, readLocale, () => 'th');
  const t = locale === 'en' ? en : th;
  return (
    <html lang={locale}>
      <body>
        <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
          <h1 className="text-xl font-bold">{t.loadFailed}</h1>
          <button
            type="button"
            onClick={() => location.reload()}
            className="min-h-11 rounded-lg border border-border bg-surface px-6 font-semibold"
          >
            {t.retry}
          </button>
        </main>
      </body>
    </html>
  );
}
