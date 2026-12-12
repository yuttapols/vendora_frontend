import 'server-only';
import type { ApiClient } from '@vendora/api-client';
import type { Locale } from '@vendora/i18n';
import { headers } from 'next/headers';
import { createServerClient } from './server-client';
import { visitorHeaders } from './visitor';

/** Calls from Server Components: the page's locale and the visitor's cookies and IP. */
export async function serverApi(locale: Locale): Promise<ApiClient> {
  return createServerClient(locale, visitorHeaders(await headers()));
}
