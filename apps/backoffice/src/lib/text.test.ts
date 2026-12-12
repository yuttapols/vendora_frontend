import { describe, expect, it } from 'vitest';
import { initialOf } from './text';

describe('initialOf', () => {
  it('initial_skipsThaiLeadingVowels', () => {
    expect(initialOf('เจ้าของ ร้าน')).toBe('จ');
    expect(initialOf('ไก่ทอด')).toBe('ก');
    expect(initialOf('  vendora')).toBe('V');
    expect(initialOf('')).toBe('?');
  });
});
