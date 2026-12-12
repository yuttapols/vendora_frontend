import { createApiClient, type ApiClient } from '@vendora/api-client';
import type { Locale } from '@vendora/i18n';
import { CLIENT_VERSION } from './api';
import { apiOrigin } from './api-origin';

/** Calls from the Next server itself, over the internal API URL. */
export function createServerClient(locale: Locale, headers: Record<string, string>): ApiClient {
  return createApiClient({
    baseUrl: apiOrigin(process.env.API_INTERNAL_URL ?? 'http://localhost:8080/api/v1'),
    locale: () => locale,
    client: 'storefront',
    clientVersion: CLIENT_VERSION,
    headers: () => headers,
    getAccessToken: () => null,
    refresh: async () => null,
    onSessionExpired: () => {},
  });
}
