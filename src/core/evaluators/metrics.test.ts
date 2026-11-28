import { describe, expect, it } from 'vitest';
import { dcgAtK, meanOfDefined, ndcgAtK, recallAtK, reciprocalRank } from './metrics';

/*
 * Hand-computed reference values.
 *
 * Example A: ranking gains [0, 1, 0, 1], three relevant items exist [1, 1, 1].
 *   Recall@1 = 0/3, Recall@2 = 1/3, Recall@4 = 2/3
 *   RR       = 1/2 (first relevant item at rank 2)
 *   DCG@4    = 1/log2(3) + 1/log2(5) = 0.630930 + 0.430677 = 1.061606
 *   IDCG@4   = 1/log2(2) + 1/log2(3) + 1/log2(4) = 1 + 0.630930 + 0.5 = 2.130930
 *   nDCG@4   = 1.061606 / 2.130930 = 0.498189
 *   nDCG@2   = 0.630930 / (1 + 0.630930) = 0.386853
 *
 * Example B (graded): gains [0.5, 1], relevant [1, 0.5].
 *   DCG@2  = 0.5/1 + 1/log2(3) = 1.130930
 *   IDCG@2 = 1/1 + 0.5/log2(3) = 1.315465
 *   nDCG@2 = 0.859719
 */
const A = { gains: [0, 1, 0, 1], relevantGains: [1, 1, 1] };
const B = { gains: [0.5, 1], relevantGains: [1, 0.5] };

describe('recallAtK', () => {
  it('matches the hand-computed values', () => {
    expect(recallAtK(A, 1)).toBe(0);
    expect(recallAtK(A, 2)).toBeCloseTo(1 / 3, 12);
    expect(recallAtK(A, 4)).toBeCloseTo(2 / 3, 12);
    expect(recallAtK(A, 100)).toBeCloseTo(2 / 3, 12);
  });

  it('counts a partially relevant item as found', () => {
    expect(recallAtK(B, 1)).toBe(0.5);
  });
});

describe('reciprocalRank', () => {
  it('is 1 / rank of the first relevant item', () => {
    expect(reciprocalRank(A)).toBe(0.5);
    expect(reciprocalRank(B)).toBe(1);
  });

  it('is 0 when relevant items exist but none was retrieved', () => {
    expect(reciprocalRank({ gains: [0, 0], relevantGains: [1] })).toBe(0);
  });
});

describe('ndcgAtK', () => {
  it('matches the hand-computed values', () => {
    expect(dcgAtK(A.gains, 4)).toBeCloseTo(1.061606, 6);
    expect(ndcgAtK(A, 4)).toBeCloseTo(0.498189, 6);
    expect(ndcgAtK(A, 2)).toBeCloseTo(0.386853, 6);
    expect(ndcgAtK(B, 2)).toBeCloseTo(0.859719, 6);
  });

  it('is 1 for an ideal ranking and 0 when nothing relevant is retrieved', () => {
    expect(ndcgAtK({ gains: [1, 0.5, 0], relevantGains: [0.5, 1] }, 3)).toBeCloseTo(1, 12);
    expect(ndcgAtK({ gains: [0, 0, 0], relevantGains: [1] }, 3)).toBe(0);
  });

  it('only looks at the top k', () => {
    expect(ndcgAtK({ gains: [0, 1], relevantGains: [1] }, 1)).toBe(0);
  });
});

describe('undefined metrics', () => {
  const noRelevant = { gains: [0, 0], relevantGains: [] };

  it('returns null, not 0, when no relevant item exists', () => {
    expect(recallAtK(noRelevant, 5)).toBeNull();
    expect(reciprocalRank(noRelevant)).toBeNull();
    expect(ndcgAtK(noRelevant, 5)).toBeNull();
  });

  it('meanOfDefined skips nulls instead of counting them as 0', () => {
    expect(meanOfDefined([1, null, 0.5])).toBe(0.75);
    expect(meanOfDefined([null, null])).toBeNull();
    expect(meanOfDefined([])).toBeNull();
  });
});

describe('input validation', () => {
  it('rejects a ranking with more relevant items than exist', () => {
    expect(() => recallAtK({ gains: [1, 1], relevantGains: [1] }, 2)).toThrow(RangeError);
  });

  it('rejects a retrieved grade that no relevant item has (would allow nDCG > 1)', () => {
    expect(() => ndcgAtK({ gains: [1], relevantGains: [0.5] }, 1)).toThrow(RangeError);
    expect(() => ndcgAtK({ gains: [0.5, 0.5], relevantGains: [0.5, 1] }, 2)).toThrow(RangeError);
    expect(ndcgAtK({ gains: [0.5, 1], relevantGains: [1, 0.5] }, 2)).toBeLessThanOrEqual(1);
  });

  it('rejects negative or non-finite grades', () => {
    expect(() => ndcgAtK({ gains: [-1], relevantGains: [1] }, 1)).toThrow(RangeError);
    expect(() => reciprocalRank({ gains: [Number.NaN], relevantGains: [1] })).toThrow(RangeError);
  });
});
