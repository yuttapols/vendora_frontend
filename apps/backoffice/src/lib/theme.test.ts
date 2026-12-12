import { beforeEach, expect, it, vi } from 'vitest';
import { applyColorScheme, saveColorScheme, storedColorScheme } from './theme';

const isDark = () => document.documentElement.classList.contains('dark');

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('matchMedia', () => ({ matches: true })); // a computer set to dark
  return () => vi.unstubAllGlobals();
});

it('firstVisit_isLight_alsoOnAComputerSetToDark', () => {
  expect(storedColorScheme()).toBe('light');
  applyColorScheme(storedColorScheme());
  expect(isDark()).toBe(false);
});

it.each(['light', 'dark', 'system'] as const)('choice_%s_isRemembered', (scheme) => {
  saveColorScheme(scheme);
  expect(storedColorScheme()).toBe(scheme);
  expect(isDark()).toBe(scheme !== 'light');
});
