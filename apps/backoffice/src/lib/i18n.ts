import { resolveLocale, type Locale } from '@vendora/i18n';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enAuth from '../../locales/en/auth.json';
import enCommon from '../../locales/en/common.json';
import enConsole from '../../locales/en/console.json';
import enNav from '../../locales/en/nav.json';
import enOnboarding from '../../locales/en/onboarding.json';
import enSettings from '../../locales/en/settings.json';
import enStaff from '../../locales/en/staff.json';
import thAuth from '../../locales/th/auth.json';
import thCommon from '../../locales/th/common.json';
import thConsole from '../../locales/th/console.json';
import thNav from '../../locales/th/nav.json';
import thOnboarding from '../../locales/th/onboarding.json';
import thSettings from '../../locales/th/settings.json';
import thStaff from '../../locales/th/staff.json';

export const LOCALE_KEY = 'vendora.locale';

function storedLocale(): string | undefined {
  try {
    return localStorage.getItem(LOCALE_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

void i18n.use(initReactI18next).init({
  resources: {
    th: {
      common: thCommon,
      nav: thNav,
      auth: thAuth,
      settings: thSettings,
      onboarding: thOnboarding,
      staff: thStaff,
      console: thConsole,
    },
    en: {
      common: enCommon,
      nav: enNav,
      auth: enAuth,
      settings: enSettings,
      onboarding: enOnboarding,
      staff: enStaff,
      console: enConsole,
    },
  },
  lng: resolveLocale([storedLocale()], 'th'),
  fallbackLng: 'th',
  defaultNS: 'common',
  ns: ['common', 'nav', 'auth', 'settings', 'onboarding', 'staff', 'console'],
  interpolation: { escapeValue: false }, // React escapes output
  returnNull: false,
});

export function currentLocale(): Locale {
  return resolveLocale([i18n.language], 'th');
}

/** User's explicit choice: stored locally only (no server endpoint for users.locale in Iteration 1). */
export function chooseLocale(locale: Locale): void {
  try {
    localStorage.setItem(LOCALE_KEY, locale);
  } catch {
    // storage unavailable (private mode): the choice lasts for this tab only
  }
  void i18n.changeLanguage(locale);
  document.documentElement.lang = locale;
}

/** After login: the account's locale applies unless the user picked one on this device. */
export function applyAccountLocale(accountLocale: string | undefined): void {
  const locale = resolveLocale([storedLocale(), accountLocale], 'th');
  void i18n.changeLanguage(locale);
  document.documentElement.lang = locale;
}

export default i18n;
