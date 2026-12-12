import { isLocale, resolveLocale, type Locale } from '@vendora/i18n';

export const LOCALE_COOKIE = 'NEXT_LOCALE';

/** Language tags of an Accept-Language header, most wanted first; q=0 means "not this one". */
function parseAcceptLanguage(header: string | undefined): string[] {
  return (header ?? '')
    .split(',')
    .map((part) => {
      const [tag = '', ...params] = part.trim().split(';');
      const q = params.map((p) => /^\s*q=([\d.]+)\s*$/.exec(p)?.[1]).find(Boolean);
      return { tag, q: q === undefined ? 1 : Number(q) };
    })
    .filter((l) => l.tag && l.q > 0)
    .sort((a, b) => b.q - a.q)
    .map((l) => l.tag);
}

/**
 * The customer's own choice wins everywhere; a shop page then uses the shop's language, and pages
 * without a shop (landing, signup) follow the browser, then Thai.
 */
export function pickLocale({
  cookie,
  acceptLanguage,
  shopDefault,
}: {
  cookie?: string;
  acceptLanguage?: string;
  shopDefault?: Locale;
}): Locale {
  if (isLocale(cookie)) return cookie;
  return shopDefault ?? resolveLocale(parseAcceptLanguage(acceptLanguage), 'th');
}
