import { createServerClient } from './server-client';

export const GUEST_COOKIE = 'vg';
const GUEST_TIMEOUT_MS = 2000;

/**
 * Who is asking, for calls the Next server makes on a visitor's behalf. The API rate-limits by IP and
 * trusts X-Forwarded-For only from its own network (TRUSTED_PROXY_REGEX); Caddy sets it, so a visitor cannot forge it.
 */
export function visitorHeaders(incoming: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  const cookie = incoming.get('cookie');
  const ip = incoming.get('x-forwarded-for');
  if (cookie) out.Cookie = cookie;
  if (ip) out['X-Forwarded-For'] = ip;
  return out;
}

/** The Set-Cookie of the guest id the API issues on the first shop visit; the page works without it. */
export async function guestCookieFor(slug: string, headers: Record<string, string>): Promise<string[]> {
  try {
    const { response } = await createServerClient('th', headers).GET('/api/v1/public/shops/{slug}', {
      params: { path: { slug } },
      signal: AbortSignal.timeout(GUEST_TIMEOUT_MS),
    });
    return response.headers.getSetCookie().filter((c) => c.startsWith(`${GUEST_COOKIE}=`));
  } catch {
    return [];
  }
}
