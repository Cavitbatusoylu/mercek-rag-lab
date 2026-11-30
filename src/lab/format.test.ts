import { describe, expect, it } from 'vitest';
import { formatDecimal, formatDelta, formatDuration, formatInteger, formatMetric, UNDEFINED_METRIC } from './format';

describe('Turkish number formatting', () => {
  it('formats metrics with three decimals and a decimal comma', () => {
    expect(formatMetric(0.5)).toBe('0,500');
    expect(formatMetric(1)).toBe('1,000');
    expect(formatMetric(2 / 3)).toBe('0,667');
  });

  it('says a metric is undefined instead of showing a number', () => {
    expect(formatMetric(null)).toBe(UNDEFINED_METRIC);
  });

  it('signs deltas with a real minus sign and shows an exact zero without a sign', () => {
    expect(formatDelta(0.25)).toBe('+0,250');
    expect(formatDelta(-0.25)).toBe('−0,250');
    expect(formatDelta(0)).toBe('0,000');
    expect(formatDelta(null)).toBe('—');
  });

  it('treats a difference that rounds to zero as zero, not as "−0,000"', () => {
    expect(formatDelta(-0.0004)).toBe('0,000');
    expect(formatDelta(0.0004)).toBe('0,000');
  });

  it('formats durations, with a floor for immeasurably short runs', () => {
    expect(formatDuration(0.05)).toBe('< 0,1 ms');
    expect(formatDuration(0.1)).toBe('0,1 ms');
    expect(formatDuration(12.34)).toBe('12,3 ms');
  });

  it('groups thousands with a dot and drops trailing zeros from decimals', () => {
    expect(formatInteger(1234567)).toBe('1.234.567');
    expect(formatDecimal(1.2)).toBe('1,2');
    expect(formatDecimal(0.75)).toBe('0,75');
    expect(formatDecimal(3)).toBe('3');
  });
});
