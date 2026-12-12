import type { Locale } from '@vendora/i18n';
import enCommon from '../../messages/en/common.json';
import enLanding from '../../messages/en/landing.json';
import enSignup from '../../messages/en/signup.json';
import thCommon from '../../messages/th/common.json';
import thLanding from '../../messages/th/landing.json';
import thSignup from '../../messages/th/signup.json';

const th = { common: thCommon, landing: thLanding, signup: thSignup };

export type AppMessages = typeof th;

// Typed against Thai, so a key missing in English fails the typecheck.
export const allMessages: Record<Locale, AppMessages> = {
  th,
  en: { common: enCommon, landing: enLanding, signup: enSignup },
};
