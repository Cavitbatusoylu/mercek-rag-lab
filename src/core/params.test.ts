import { describe, expect, it } from 'vitest';
import { booleanParam, numberParam, resolveParams, stringParam, type ParamSpec } from './params';

const SPECS: readonly ParamSpec[] = [
  { kind: 'number', key: 'size', label: 'Boyut', min: 50, max: 500, step: 10, default: 300 },
  { kind: 'boolean', key: 'snap', label: 'Hizala', default: true },
  {
    kind: 'select',
    key: 'casing',
    label: 'Harf',
    options: [
      { value: 'turkish', label: 'Türkçe' },
      { value: 'none', label: 'Kapalı' },
    ],
    default: 'turkish',
  },
];

describe('resolveParams', () => {
  it('fills in defaults', () => {
    expect(resolveParams(SPECS)).toEqual({ size: 300, snap: true, casing: 'turkish' });
  });

  it('keeps valid values', () => {
    expect(resolveParams(SPECS, { size: 120, snap: false, casing: 'none' })).toEqual({
      size: 120,
      snap: false,
      casing: 'none',
    });
  });

  it('clamps numbers and falls back on wrong types or unknown options', () => {
    expect(resolveParams(SPECS, { size: 10_000, snap: 'yes', casing: 'klingon' })).toEqual({
      size: 500,
      snap: true,
      casing: 'turkish',
    });
    expect(resolveParams(SPECS, { size: -5 }).size).toBe(50);
    expect(resolveParams(SPECS, { size: Number.NaN }).size).toBe(300);
    expect(resolveParams(SPECS, { size: '120' }).size).toBe(300);
  });

  it('drops keys without a spec', () => {
    expect(resolveParams(SPECS, { evil: 1 })).not.toHaveProperty('evil');
  });
});

describe('typed getters', () => {
  const values = resolveParams(SPECS);

  it('return the typed value', () => {
    expect(numberParam(values, 'size')).toBe(300);
    expect(booleanParam(values, 'snap')).toBe(true);
    expect(stringParam(values, 'casing')).toBe('turkish');
  });

  it('fail loudly on a missing key or wrong type', () => {
    expect(() => numberParam(values, 'missing')).toThrow(/missing/);
    expect(() => numberParam(values, 'snap')).toThrow(/number/);
  });
});
