import { describe, expect, it } from 'vitest';
import { dayName, formatDate, formatDateTime, formatMoney, formatTime } from './format';
import { resolveLocale } from './locales';

describe('formatMoney', () => {
  it('money_th_and_en', () => {
    expect(formatMoney(128000, 'th')).toBe('฿1,280.00');
    expect(formatMoney(128000, 'en')).toBe('฿1,280.00');
    expect(formatMoney(0, 'th')).toBe('฿0.00');
    expect(formatMoney(-50, 'en')).toBe('-฿0.50');
  });

  it('money_rejectsNonInteger', () => {
    expect(() => formatMoney(12.5, 'th')).toThrow();
    expect(() => formatMoney(Number.NaN, 'th')).toThrow();
  });
});

describe('formatDate', () => {
  it('date_th_usesBuddhistYear', () => {
    expect(formatDate('2026-12-12', 'th', 'Asia/Bangkok')).toContain('2569');
    expect(formatDate('2026-12-12', 'en', 'Asia/Bangkok')).toContain('2026');
  });

  it('date_usesShopTimezone', () => {
    expect(formatDate('2026-12-12T17:30:00Z', 'en', 'Asia/Bangkok')).toContain('13');
    expect(formatDate('2026-12-12T17:30:00Z', 'en', 'UTC')).toContain('12');
  });

  it('date_rejectsInvalid', () => {
    expect(() => formatDate('not-a-date', 'th', 'Asia/Bangkok')).toThrow();
  });
});

describe('formatDateTime', () => {
  it('dateTime_usesTimezoneAndLocaleClock', () => {
    const en = formatDateTime('2026-12-12T17:30:00Z', 'en', 'Asia/Bangkok');
    expect(en).toContain('Dec 13, 2026');
    expect(en).toMatch(/12:30\sAM/);
    const th = formatDateTime('2026-12-12T17:30:00Z', 'th', 'Asia/Bangkok');
    expect(th).toContain('2569');
    expect(th).toContain('00:30');
    expect(() => formatDateTime('nope', 'th', 'Asia/Bangkok')).toThrow();
  });
});

describe('formatTime and dayName', () => {
  it('time_formatsHhmm', () => {
    expect(formatTime('09:05', 'th')).toBe('09:05');
    expect(formatTime('21:30', 'en')).toBe('9:30 PM');
    expect(() => formatTime('25:00', 'en')).toThrow();
  });

  it('dayName_isoMondayFirst', () => {
    expect(dayName(1, 'en')).toBe('Monday');
    expect(dayName(7, 'en')).toBe('Sunday');
    expect(dayName(1, 'th')).toBe('วันจันทร์');
  });
});

describe('resolveLocale', () => {
  it('resolveLocale_prefersFirstSupported', () => {
    expect(resolveLocale([undefined, 'fr', 'en-US', 'th'], 'th')).toBe('en');
    expect(resolveLocale(['TH'], 'en')).toBe('th');
    expect(resolveLocale([undefined, 'ja'], 'th')).toBe('th');
  });
});
