import { describe, expect, it } from 'vitest';
import { contrastRatio, parseHex, relativeLuminance } from './contrast';

describe('contrast', () => {
  it('parses #rrggbb colours case-insensitively', () => {
    expect(parseHex('#0B6B78')).toEqual([11, 107, 120]);
    expect(parseHex('#ffffff')).toEqual([255, 255, 255]);
  });

  it('rejects other formats instead of guessing', () => {
    expect(() => parseHex('#fff')).toThrow();
    expect(() => parseHex('rgb(0 0 0)')).toThrow();
  });

  it('computes luminance at the extremes', () => {
    expect(relativeLuminance([0, 0, 0])).toBe(0);
    expect(relativeLuminance([255, 255, 255])).toBeCloseTo(1, 10);
  });

  it('matches reference ratios', () => {
    // Black on white is the maximum, 21:1.
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    // Order does not matter.
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 5);
    // Identical colours have no contrast.
    expect(contrastRatio('#777777', '#777777')).toBe(1);
    // #767676 on white is the well-known lightest grey that passes AA (4.54:1);
    // #777777 just fails it (4.48:1).
    expect(contrastRatio('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });
});
