import { describe, expect, it } from 'vitest';
import { testChunk } from '../testing/fixtures';
import { describeChunk, formatPercent, formatPercentPair, formatScore, formatScorePair } from './format';

describe('Turkish number formatting', () => {
  it('uses the Turkish percent sign position and decimal comma', () => {
    expect(formatPercent(0.62)).toBe('%62');
    expect(formatScore(2.3456)).toBe('2,35');
  });

  it('adds decimals until a value and its threshold read differently', () => {
    expect(formatPercentPair(0.5, 0.8)).toEqual(['%50', '%80']);
    expect(formatPercentPair(0.797, 0.8)).toEqual(['%79,7', '%80,0']);
    expect(formatScorePair(2.996, 3)).toEqual(['2,996', '3,000']);
    expect(formatScorePair(3, 3)).toEqual(['3,00', '3,00']);
  });

  it('describes a chunk by source and line range', () => {
    expect(describeChunk(testChunk('a', 0, 5))).toBe('Kaynak, satır 1');
  });
});
