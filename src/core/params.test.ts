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

  it('snaps numbers to their step, so integer parameters stay integers', () => {
    expect(resolveParams(SPECS, { size: 100.5 }).size).toBe(100);
    expect(resolveParams(SPECS, { size: 104.9 }).size).toBe(100);
    expect(resolveParams(SPECS, { size: 105 }).size).toBe(110);
    const fine: ParamSpec = { kind: 'number', key: 'k1', label: 'k1', min: 0, max: 3, step: 0.1, default: 1.2 };
    expect(resolveParams([fine], { k1: 1.25 }).k1).toBe(1.3); // not 1.3000000000000003
    expect(resolveParams([fine], { k1: 0.04 }).k1).toBe(0);
    const rows: ParamSpec = { kind: 'number', key: 'rows', label: 'Satır', min: 1, max: 10, step: 1, default: 1 };
    expect(resolveParams([rows], { rows: 1.5 }).rows).toBe(2);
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
