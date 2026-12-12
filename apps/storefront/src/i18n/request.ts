import { isLocale } from '@vendora/i18n';
import { getRequestConfig } from 'next-intl/server';
import { cookies, headers } from 'next/headers';
import { allMessages } from './messages';
import { LOCALE_COOKIE, pickLocale } from './pick-locale';

// Shop pages call setRequestLocale() with the shop's language taken into account (lib/shop-page.ts).
export default getRequestConfig(async ({ locale: passed, requestLocale }) => {
  const explicit = passed ?? (await requestLocale);
  const locale = isLocale(explicit)
    ? explicit
    : pickLocale({
        cookie: (await cookies()).get(LOCALE_COOKIE)?.value,
        acceptLanguage: (await headers()).get('accept-language') ?? undefined,
      });
  return { locale, messages: allMessages[locale], timeZone: 'Asia/Bangkok' };
});
