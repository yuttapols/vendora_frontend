export type ColorScheme = 'light' | 'dark' | 'system';
/** One setting for the whole site: the storefront and the back office share an address. */
export const COLOR_SCHEME_KEY = 'vendora.colorScheme';
/** What is on the screen now, 1 = dark: the storefront paints on the server, which cannot see localStorage. */
export const DARK_COOKIE = 'vendora.dark';
const ONE_YEAR = 60 * 60 * 24 * 365;

function prefersDark(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
}

export function applyColorScheme(scheme: ColorScheme, root: HTMLElement = document.documentElement): void {
  const dark = scheme === 'dark' || (scheme === 'system' && prefersDark());
  root.classList.toggle('dark', dark);
  document.cookie = `${DARK_COOKIE}=${dark ? 1 : 0}; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax`;
}

/** Light until the user picks something else, also on a computer set to dark. */
export function storedColorScheme(): ColorScheme {
  try {
    const v = localStorage.getItem(COLOR_SCHEME_KEY);
    return v === 'dark' || v === 'system' ? v : 'light';
  } catch {
    return 'light';
  }
}

export function saveColorScheme(scheme: ColorScheme): void {
  try {
    localStorage.setItem(COLOR_SCHEME_KEY, scheme);
  } catch {
    // ignore: light again next time
  }
  applyColorScheme(scheme);
}
