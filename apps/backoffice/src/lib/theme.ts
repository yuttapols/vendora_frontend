import { buildPalette, isPresetName, toCssVars } from '@vendora/ui';

export type ColorScheme = 'light' | 'dark' | 'system';
export const COLOR_SCHEME_KEY = 'vendora.colorScheme';

export interface ThemeLike {
  preset?: string;
  primaryHex?: string;
}

/** Writes the shop palette as CSS variables on <html>; unknown presets fall back to the Vendora brand. */
export function applyTheme(
  theme: ThemeLike | null | undefined,
  root: HTMLElement = document.documentElement,
): void {
  const preset = theme?.preset && isPresetName(theme.preset) ? theme.preset : 'vendora';
  const vars = toCssVars(buildPalette({ preset, primaryHex: theme?.primaryHex }));
  for (const [name, value] of Object.entries(vars)) {
    root.style.setProperty(name, value);
  }
}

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
