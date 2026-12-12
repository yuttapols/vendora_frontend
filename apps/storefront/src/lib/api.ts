import { createApiClient } from '@vendora/api-client';
import type { Locale } from '@vendora/i18n';
import { apiOrigin } from './api-origin';

export const CLIENT_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? '0.0.0';

/** The language the server rendered this page in. */
export function pageLocale(): Locale {
  return document.documentElement.lang === 'en' ? 'en' : 'th';
}

/** Anonymous calls from the browser (signup, backend messages); server code uses server-api.ts. */
export const browserApi = createApiClient({
  baseUrl: apiOrigin(process.env.NEXT_PUBLIC_API_BASE),
  locale: pageLocale,
  client: 'storefront',
  clientVersion: CLIENT_VERSION,
  getAccessToken: () => null,
  refresh: async () => null,
  onSessionExpired: () => {},
});
