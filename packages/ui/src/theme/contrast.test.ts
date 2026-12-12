import { describe, expect, it } from 'vitest';
import { contrastRatio } from './contrast';

describe('contrastRatio', () => {
  it('blackOnWhite_is21', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
  });

  it('sameColor_is1', () => {
    expect(contrastRatio('#2563EB', '#2563eb')).toBeCloseTo(1, 5);
  });

  it('isSymmetric_andMatchesWcagExample', () => {
    // #767676 on white is the classic 4.54:1 boundary colour.
    expect(contrastRatio('#FFFFFF', '#767676')).toBeCloseTo(4.54, 2);
    expect(contrastRatio('#767676', '#FFFFFF')).toBeCloseTo(4.54, 2);
  });
});
