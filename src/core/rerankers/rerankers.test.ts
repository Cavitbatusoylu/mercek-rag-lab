import { describe, expect, it } from 'vitest';
import { textChunk } from '../testing/fixtures';
import type { AnalyzerOptions } from '../text/analyze';
import type { RetrievalResult } from '../types';
import { noReranker, proximityMatch, proximityReranker } from './rerankers';

const ANALYZER: AnalyzerOptions = { casing: 'turkish', foldDiacritics: false, stemming: false };

describe('proximity match', () => {
  it('finds the smallest window containing every matched query term', () => {
    expect(proximityMatch('arı x y bal', ['arı', 'bal'], ANALYZER)).toEqual({ matched: 2, window: 4, proximity: 0.5 });
    expect(proximityMatch('arı x y bal arı', ['arı', 'bal'], ANALYZER)).toEqual({ matched: 2, window: 2, proximity: 1 });
    expect(proximityMatch('Bal ve arı ve kovan', ['arı', 'bal', 'kovan', 'yok'], ANALYZER)).toEqual({ matched: 3, window: 5, proximity: 0.6 });
  });

  it('does not measure proximity with fewer than two matched terms', () => {
    expect(proximityMatch('arı arı arı', ['arı', 'bal'], ANALYZER)).toEqual({ matched: 1, window: null, proximity: 0 });
    expect(proximityMatch('kovan', ['arı'], ANALYZER)).toEqual({ matched: 0, window: null, proximity: 0 });
  });
});

describe('rerankers', () => {
  const far = textChunk('far', 'arı x y z bal');
  const near = textChunk('near', 'arı bal');
  const single = textChunk('single', 'yalnız arı');
  const result: RetrievalResult = {
    query: 'arı bal',
    queryTerms: ['arı', 'bal'],
    candidates: [
      { chunk: far, score: 2, rank: 1 },
      { chunk: near, score: 1.9, rank: 2 },
      { chunk: single, score: 1, rank: 3 },
    ],
  };

  it('"none" passes the retrieval result through unchanged', () => {
    expect(noReranker.rerank({ result, analyzer: ANALYZER }, {})).toBe(result);
  });

  it('boosts candidates whose terms occur close together and re-ranks them (hand-computed)', () => {
    const reranked = proximityReranker.rerank({ result, analyzer: ANALYZER }, { weight: 0.5 });
    // far: window 5 → proximity 0.4, coverage 1 → × 1.2 = 2.4; near: × 1.5 = 2.85; single: × 1.
    expect(reranked.candidates.map((c) => c.chunk.id)).toEqual(['near', 'far', 'single']);
    expect(reranked.candidates.map((c) => c.rank)).toEqual([1, 2, 3]);
    expect(reranked.candidates[0]!.score).toBeCloseTo(2.85, 12);
    expect(reranked.candidates[1]!.score).toBeCloseTo(2.4, 12);
    expect(reranked.candidates[0]!.rerank).toMatchObject({ retrievalScore: 1.9, retrievalRank: 2, factor: 1.5 });
    expect(reranked.candidates[2]!.rerank?.factor).toBe(1);
    expect(reranked.query).toBe(result.query);
  });

  it('keeps the retrieval order with weight 0', () => {
    const reranked = proximityReranker.rerank({ result, analyzer: ANALYZER }, { weight: 0 });
    expect(reranked.candidates.map((c) => c.chunk.id)).toEqual(['far', 'near', 'single']);
  });
});
