import { describe, expect, it } from 'vitest';
import { slugify } from './slugify';

describe('slugify', () => {
  it('slugify_latinName', () => {
    expect(slugify('  Café & Bakery No.1 ')).toBe('cafe-bakery-no-1');
    expect(slugify('ร้าน Vendora Coffee')).toBe('vendora-coffee');
  });

  it('slugify_thaiOrTooShort_leavesItEmpty', () => {
    expect(slugify('บ้านส้มตำ')).toBe('');
    expect(slugify('ร้าน A')).toBe('');
  });

  it('slugify_cutsAt40WithoutTrailingHyphen', () => {
    expect(slugify('a'.repeat(39) + ' bcd')).toBe('a'.repeat(39));
  });
});
