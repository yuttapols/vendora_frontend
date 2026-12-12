import { isLocale } from '@vendora/i18n';
import { getRequestConfig } from 'next-intl/server';
import { cookies, headers } from 'next/headers';
import { allMessages } from './messages';
import { LOCALE_COOKIE, pickLocale } from './pick-locale';

// `locale` is set when a page passes it itself: shop pages do, with the shop's language.
export default getRequestConfig(async ({ locale: explicit }) => {
  const locale = isLocale(explicit)
    ? explicit
    : pickLocale({
        cookie: (await cookies()).get(LOCALE_COOKIE)?.value,
        acceptLanguage: (await headers()).get('accept-language') ?? undefined,
      });
  return { locale, messages: allMessages[locale], timeZone: 'Asia/Bangkok' };
});
