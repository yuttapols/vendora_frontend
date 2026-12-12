export type ColorScheme = 'light' | 'dark' | 'system';
export const COLOR_SCHEME_KEY = 'vendora.colorScheme';

function prefersDark(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
}

export function applyColorScheme(scheme: ColorScheme, root: HTMLElement = document.documentElement): void {
  root.classList.toggle('dark', scheme === 'dark' || (scheme === 'system' && prefersDark()));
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
