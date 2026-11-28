import { describe, expect, it } from 'vitest';
import type { Chunk } from '../types';
import { bm25Retriever, buildBm25Index, idf, type Bm25Options } from './bm25';

function chunk(id: string, text: string, contextPrefix?: string): Chunk {
  const base: Chunk = {
    id,
    index: 0,
    text,
    metadata: {
      sourceId: 'test',
      sourceType: 'text',
      sourceTitle: 'Test',
      location: { lineStart: 1, lineEnd: 1 },
      date: '2026-01-01',
      tags: [],
      range: { start: 0, end: text.length },
    },
  };
  return contextPrefix ? { ...base, contextPrefix } : base;
}

const DEFAULTS: Bm25Options = { k1: 1.2, b: 0.75, casing: 'turkish', foldDiacritics: false, stemming: false };
const ids = (result: ReturnType<ReturnType<typeof buildBm25Index>['search']>) =>
  result.candidates.map((candidate) => candidate.chunk.id);

/*
 * Hand-computed example. Three chunks, N = 3, lengths 2, 3, 1, avgdl = 2.
 *   d1 = "arı bal", d2 = "arı arı kovan", d3 = "kovan"
 *
 * Query "arı": df = 2, idf = ln(1 + 1.5/2.5) = ln 1.6 = 0.470004
 *   d1: tf 1, |d|/avgdl 1   → 1·2.2 / (1 + 1.2·1)     = 1        → 0.470004
 *   d2: tf 2, |d|/avgdl 1.5 → 2·2.2 / (2 + 1.2·1.375) = 1.205479 → 0.566580
 *   d3: no match            → not a candidate
 *
 * Query "kovan bal": idf(kovan) = ln 1.6 = 0.470004, idf(bal) = ln(1 + 2.5/1.5) = 0.980829
 *   d1: bal  tf 1, ratio 1   → 1        → 0.980829
 *   d2: kovan tf 1, ratio 1.5 → 2.2/2.65 → 0.390192
 *   d3: kovan tf 1, ratio 0.5 → 2.2/1.75 → 0.590862
 */
const corpus = [chunk('d1', 'arı bal'), chunk('d2', 'arı arı kovan'), chunk('d3', 'kovan')];

describe('BM25 scoring', () => {
  it('idf matches the formula', () => {
    expect(idf(3, 2)).toBeCloseTo(Math.log(1.6), 12);
    expect(idf(3, 1)).toBeCloseTo(0.980829, 6);
    expect(idf(1, 1)).toBeGreaterThan(0); // never negative, even for a term in every chunk
  });

  it('matches the hand-computed single-term example', () => {
    const result = buildBm25Index(corpus, DEFAULTS).search('arı');
    expect(ids(result)).toEqual(['d2', 'd1']);
    expect(result.candidates[0]!.score).toBeCloseTo(0.56658, 5);
    expect(result.candidates[1]!.score).toBeCloseTo(0.470004, 6);
    expect(result.candidates.map((c) => c.rank)).toEqual([1, 2]);
  });

  it('matches the hand-computed multi-term example', () => {
    const result = buildBm25Index(corpus, DEFAULTS).search('kovan bal');
    expect(ids(result)).toEqual(['d1', 'd3', 'd2']);
    expect(result.candidates.map((c) => Number(c.score.toFixed(6)))).toEqual([0.980829, 0.590862, 0.390192]);
  });

  it('breakdown contributions sum to the score', () => {
    const [top] = buildBm25Index(corpus, DEFAULTS).search('kovan arı bal').candidates;
    const sum = top!.breakdown!.reduce((total, part) => total + part.contribution, 0);
    expect(sum).toBeCloseTo(top!.score, 12);
  });

  it('b = 0 ignores length, k1 = 0 ignores repetition', () => {
    const noLength = buildBm25Index(corpus, { ...DEFAULTS, b: 0 }).search('arı');
    expect(noLength.candidates[0]!.score / noLength.candidates[1]!.score).toBeCloseTo(4.4 / 3.2, 10);
    const noTf = buildBm25Index(corpus, { ...DEFAULTS, k1: 0 }).search('arı');
    expect(noTf.candidates[0]!.score).toBeCloseTo(noTf.candidates[1]!.score, 12);
  });
});

describe('candidate list contract', () => {
  it('contains only matching chunks, sorted by score, ties in source order', () => {
    const twins = [chunk('a', 'bal'), chunk('b', 'polen'), chunk('c', 'bal')];
    const result = buildBm25Index(twins, DEFAULTS).search('bal');
    expect(ids(result)).toEqual(['a', 'c']);
  });

  it('returns no candidates when nothing matches', () => {
    expect(buildBm25Index(corpus, DEFAULTS).search('propolis').candidates).toEqual([]);
  });

  it('reports each distinct query term once, after normalisation', () => {
    expect(buildBm25Index(corpus, DEFAULTS).search('Arı ARI arı').queryTerms).toEqual(['arı']);
  });

  it('indexes the context prefix but keeps the chunk text unchanged', () => {
    const row = chunk('row', 'YK-08,2026-06-15,Dere Boyu', 'kovan_no,tarih,mevki');
    const result = buildBm25Index([row], DEFAULTS).search('mevki');
    expect(ids(result)).toEqual(['row']);
    expect(result.candidates[0]!.chunk.text).toBe('YK-08,2026-06-15,Dere Boyu');
  });
});

describe('Turkish normalisation and stemming change what matches', () => {
  const handbook = [
    chunk('kurul', 'Genel kurul her yıl şubat ayının ilk cumartesi günü toplanır.'),
    chunk('kovan', 'Her kovan kayıt defterine işlenir.'),
    chunk('varroa', 'Bu küçük parazit, ergin arılara tutunarak onları zayıflatır.'),
  ];

  it('an upper-case question matches only with Turkish lower-casing', () => {
    const query = 'GENEL KURUL NE ZAMAN TOPLANIR?';
    const turkish = buildBm25Index(handbook, DEFAULTS).search(query);
    const naive = buildBm25Index(handbook, { ...DEFAULTS, casing: 'naive' }).search(query);
    expect(turkish.queryTerms).toContain('toplanır');
    expect(naive.queryTerms).toContain('toplanir');
    const contribution = (r: typeof turkish, term: string) =>
      r.candidates[0]?.breakdown?.find((part) => part.term === term)?.tf ?? 0;
    expect(contribution(turkish, 'toplanır')).toBe(1);
    expect(contribution(naive, 'toplanir')).toBe(0);
  });

  it('casing "none" does not match capitals at all', () => {
    expect(buildBm25Index(handbook, { ...DEFAULTS, casing: 'none' }).search('KURUL').candidates).toEqual([]);
  });

  it('an inflected query word matches the stem only with stemming', () => {
    expect(ids(buildBm25Index(handbook, DEFAULTS).search('kovanlarda'))).toEqual([]);
    expect(ids(buildBm25Index(handbook, { ...DEFAULTS, stemming: true }).search('kovanlarda'))).toEqual(['kovan']);
  });

  it('a question typed without Turkish letters matches only with diacritic folding', () => {
    expect(ids(buildBm25Index(handbook, DEFAULTS).search('arilara'))).toEqual([]);
    expect(ids(buildBm25Index(handbook, { ...DEFAULTS, foldDiacritics: true }).search('arilara'))).toEqual(['varroa']);
  });
});

describe('bm25Retriever component', () => {
  it('fills in defaults and repairs invalid parameters', () => {
    const index = bm25Retriever.index(corpus, { k1: 99, casing: 'klingon' });
    const clamped = buildBm25Index(corpus, { ...DEFAULTS, k1: 3 }).search('arı');
    expect(index.search('arı').candidates.map((c) => c.score)).toEqual(clamped.candidates.map((c) => c.score));
  });
});
