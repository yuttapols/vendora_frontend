import { expect, it } from 'vitest';
import { pickLocale } from './pick-locale';

it('pickLocale_theVisitorsOwnChoiceWins', () => {
  expect(pickLocale({ cookie: 'en', shopDefault: 'th' })).toBe('en');
  expect(pickLocale({ cookie: 'th', shopDefault: 'en' })).toBe('th');
});

it('pickLocale_shopPageUsesTheShopsLanguage', () => {
  expect(pickLocale({ shopDefault: 'en' })).toBe('en');
  // a tampered cookie counts as no cookie
  expect(pickLocale({ cookie: '../../etc', shopDefault: 'en' })).toBe('en');
});

it('pickLocale_pageWithoutShopIsThai', () => {
  expect(pickLocale({})).toBe('th');
});
