import { describe, expect, it } from 'vitest';
import { pickLocale } from './pick-locale';

describe('pickLocale', () => {
  it('pickLocale_cookieWins', () => {
    expect(pickLocale({ cookie: 'en', acceptLanguage: 'th', shopDefault: 'th' })).toBe('en');
    expect(pickLocale({ cookie: 'th', acceptLanguage: 'en' })).toBe('th');
  });

  it('pickLocale_shopDefaultWhenNoCookie', () => {
    expect(pickLocale({ acceptLanguage: 'th-TH', shopDefault: 'en' })).toBe('en');
    // a tampered cookie counts as no cookie
    expect(pickLocale({ cookie: '../../etc', shopDefault: 'en' })).toBe('en');
  });

  it('pickLocale_unsupportedAcceptLanguageFallsBack', () => {
    expect(pickLocale({ acceptLanguage: 'ja-JP,ja;q=0.9', shopDefault: 'en' })).toBe('en');
    expect(pickLocale({ acceptLanguage: 'ja-JP,ja;q=0.9' })).toBe('th');
    expect(pickLocale({})).toBe('th');
  });

  it('pickLocale_pageWithoutShopFollowsAcceptLanguageQuality', () => {
    expect(pickLocale({ acceptLanguage: 'fr-FR,th;q=0.3,en-GB;q=0.8' })).toBe('en');
    expect(pickLocale({ acceptLanguage: 'en;q=0,th;q=0.1' })).toBe('th');
  });
});
