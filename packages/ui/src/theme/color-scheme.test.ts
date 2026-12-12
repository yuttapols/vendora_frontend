// @vitest-environment happy-dom
import { beforeEach, expect, it, vi } from 'vitest';
import {
  applyColorScheme,
  COLOR_SCHEME_KEY,
  DARK_COOKIE,
  saveColorScheme,
  storedColorScheme,
} from './color-scheme';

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

it.each(['light', 'dark'] as const)('choice_%s_isRemembered', (scheme) => {
  saveColorScheme(scheme);
  expect(storedColorScheme()).toBe(scheme);
  expect(isDark()).toBe(scheme === 'dark');
});

// "As the computer" was a third choice until VDR-158.
it('olderChoice_system_becomesLight', () => {
  localStorage.setItem(COLOR_SCHEME_KEY, 'system');
  expect(storedColorScheme()).toBe('light');
});

// The storefront paints on the server, where only a cookie can tell.
it('theServerIsToldWhatIsOnTheScreen', () => {
  saveColorScheme('dark');
  expect(document.cookie).toContain(`${DARK_COOKIE}=1`);
  saveColorScheme('light');
  expect(document.cookie).toContain(`${DARK_COOKIE}=0`);
});
