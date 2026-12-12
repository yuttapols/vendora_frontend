export type ColorScheme = 'light' | 'dark' | 'system';
export const COLOR_SCHEME_KEY = 'vendora.colorScheme';

function prefersDark(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
}

export function applyColorScheme(scheme: ColorScheme, root: HTMLElement = document.documentElement): void {
  root.classList.toggle('dark', scheme === 'dark' || (scheme === 'system' && prefersDark()));
}

export function storedColorScheme(): ColorScheme {
  try {
    const v = localStorage.getItem(COLOR_SCHEME_KEY);
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch {
    return 'system';
  }
}

export function saveColorScheme(scheme: ColorScheme): void {
  try {
    if (scheme === 'system') localStorage.removeItem(COLOR_SCHEME_KEY);
    else localStorage.setItem(COLOR_SCHEME_KEY, scheme);
  } catch {
    // ignore: falls back to the OS setting next time
  }
  applyColorScheme(scheme);
}
