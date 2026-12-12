import 'server-only';
import { createApiClient, type ApiClient } from '@vendora/api-client';
import type { Locale } from '@vendora/i18n';
import { cookies } from 'next/headers';
import { CLIENT_VERSION } from './api';
import { apiOrigin } from './api-origin';

/** Calls from Server Components: the internal API URL, the page's locale and the visitor's cookies. */
export async function serverApi(locale: Locale): Promise<ApiClient> {
  const cookie = (await cookies()).toString();
  const forwarded: Record<string, string> = cookie ? { Cookie: cookie } : {};
  return createApiClient({
    baseUrl: apiOrigin(process.env.API_INTERNAL_URL ?? 'http://localhost:8080/api/v1'),
    locale: () => locale,
    client: 'storefront',
    clientVersion: CLIENT_VERSION,
    headers: () => forwarded,
    getAccessToken: () => null,
    refresh: async () => null,
    onSessionExpired: () => {},
  });
}
