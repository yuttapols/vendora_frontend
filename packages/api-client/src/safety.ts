/** Only internal paths: "/x" yes, "//evil.com", "/\evil.com" and absolute URLs fall back to "/". */
export function safeRedirect(target: string | null | undefined): string {
  if (!target || !target.startsWith('/') || target.startsWith('//') || target.startsWith('/\\')) {
    return '/';
  }
  return target;
}

/** Links built from data must be http(s); javascript:, data: and the like return null. */
export function safeHttpUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * Reads a one-time ?token= and removes it from the address bar, so it is not kept in history,
 * screenshots or the Referer of the next page.
 */
export function takeUrlToken(
  href: string = globalThis.location?.href ?? '',
  replace: (url: string) => void = (url) => history.replaceState(history.state, '', url),
): string | null {
  const url = new URL(href);
  const token = url.searchParams.get('token');
  if (token !== null) {
    url.searchParams.delete('token');
    replace(url.pathname + url.search + url.hash);
  }
  return token;
}
