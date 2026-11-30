import { describe, expect, it } from 'vitest';
import { textChunk } from '../testing/fixtures';
import type { AnalyzerOptions } from '../text/analyze';
import type { RetrievalResult } from '../types';
import { buildHybridIndex, hybridRetriever, reciprocalRankFusion } from './hybrid';
import { gaussian, mulberry32, orthonormalize, symmetricEigen } from './linalg';
import { buildLsaIndex, cosine, lsaRetriever } from './lsa';
import { buildTfidfIndex, tfidfRetriever } from './tfidf';
import { buildTfidfModel, countTerms, queryVector, smoothIdf, sparseDot } from './vectors';

const ANALYZER: AnalyzerOptions = { casing: 'turkish', foldDiacritics: false, stemming: false };
const ids = (result: RetrievalResult) => result.candidates.map((candidate) => candidate.chunk.id);

/*
 * Hand-computed TF-IDF example (raw tf). Three chunks, N = 3:
 *   d1 = "arı bal", d2 = "arı arı kovan", d3 = "kovan"
 *   idf(arı) = idf(kovan) = ln(4/3) + 1, idf(bal) = ln(4/2) + 1
 * Query "arı" is the unit vector on "arı", so cos(q, d) is d's normalised "arı" weight:
 *   d2: 2·idfA / √((2·idfA)² + idfA²) = 2/√5
 *   d1: idfA / √(idfA² + idfB²)
 */
const CORPUS = [textChunk('d1', 'arı bal'), textChunk('d2', 'arı arı kovan'), textChunk('d3', 'kovan')];

describe('TF-IDF retriever', () => {
  it('uses the smoothed idf', () => {
    expect(smoothIdf(3, 2)).toBeCloseTo(Math.log(4 / 3) + 1, 12);
    expect(smoothIdf(3, 3)).toBe(1);
  });

  it('scores with the cosine of TF-IDF vectors (hand-computed)', () => {
    const result = buildTfidfIndex(CORPUS, { ...ANALYZER, sublinearTf: false }).search('Arı');
    const idfA = smoothIdf(3, 2);
    const idfB = smoothIdf(3, 1);
    expect(ids(result)).toEqual(['d2', 'd1']);
    expect(result.candidates[0]!.score).toBeCloseTo(2 / Math.sqrt(5), 12);
    expect(result.candidates[1]!.score).toBeCloseTo(idfA / Math.sqrt(idfA ** 2 + idfB ** 2), 12);
    expect(result.queryTerms).toEqual(['arı']);
  });

  it('has the same candidates as a lexical match, and term contributions that sum to the score', () => {
    const result = buildTfidfIndex(CORPUS, { ...ANALYZER, sublinearTf: true }).search('kovan bal');
    expect(new Set(ids(result))).toEqual(new Set(['d1', 'd2', 'd3']));
    for (const candidate of result.candidates) {
      const sum = candidate.breakdown!.reduce((total, part) => total + part.contribution, 0);
      expect(sum).toBeCloseTo(candidate.score, 12);
      expect(candidate.score).toBeGreaterThan(0);
      expect(candidate.score).toBeLessThanOrEqual(1 + 1e-12);
    }
  });

  it('dampens repeated terms with sublinear tf', () => {
    const raw = buildTfidfIndex(CORPUS, { ...ANALYZER, sublinearTf: false }).search('arı');
    const sublinear = buildTfidfIndex(CORPUS, { ...ANALYZER, sublinearTf: true }).search('arı');
    const d2 = (result: RetrievalResult) => result.candidates.find((c) => c.chunk.id === 'd2')!.score;
    expect(d2(sublinear)).toBeLessThan(d2(raw));
  });

  it('declares a 0–1 score scale and builds from the registry params', () => {
    expect(tfidfRetriever.scoreScale).toEqual({ max: 1, step: 0.01, defaultMinScore: 0.1 });
    expect(ids(tfidfRetriever.index(CORPUS, {}).search('bal'))).toEqual(['d1']);
  });

  it('computes sparse dot products and query vectors over the corpus vocabulary', () => {
    const model = buildTfidfModel(CORPUS, ANALYZER, false);
    const q = queryVector(model, countTerms('arı bilinmeyen', ANALYZER));
    expect(q.ids.length).toBe(1);
    expect(sparseDot(q, q)).toBeCloseTo(1, 12);
    expect(sparseDot(q, model.vectors[2]!)).toBe(0);
  });
});

describe('linear algebra helpers', () => {
  it('generates the same pseudo-random numbers for the same seed', () => {
    const a = mulberry32(7);
    const b = mulberry32(7);
    const first = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(first);
    for (const value of first) expect(value).toBeGreaterThanOrEqual(0);
    const normal = gaussian(mulberry32(1));
    const samples = Array.from({ length: 4000 }, normal);
    const mean = samples.reduce((s, v) => s + v, 0) / samples.length;
    expect(Math.abs(mean)).toBeLessThan(0.1);
  });

  it('orthonormalises columns and zeroes dependent ones', () => {
    const columns = [Float64Array.from([1, 1, 0]), Float64Array.from([2, 2, 0]), Float64Array.from([1, 0, 1])];
    orthonormalize(columns);
    expect(cosine(columns[0]!, columns[0]!)).toBeCloseTo(1, 12);
    expect([...columns[1]!]).toEqual([0, 0, 0]);
    const [p, q] = [columns[0]!, columns[2]!];
    expect(p[0]! * q[0]! + p[1]! * q[1]! + p[2]! * q[2]!).toBeCloseTo(0, 12);
  });

  it('finds the eigenvalues and eigenvectors of a symmetric matrix, largest first', () => {
    const { values, vectors } = symmetricEigen([Float64Array.from([2, 1]), Float64Array.from([1, 2])]);
    expect(values[0]).toBeCloseTo(3, 10);
    expect(values[1]).toBeCloseTo(1, 10);
    expect(Math.abs(vectors[0]![0]!)).toBeCloseTo(Math.SQRT1_2, 10);
    expect(vectors[0]![0]! * vectors[0]![1]!).toBeGreaterThan(0);
  });
});

describe('LSA retriever', () => {
  const TOPICS = [
    textChunk('bal-1', 'bal nektar çiçek'),
    textChunk('bal-2', 'bal nektar'),
    textChunk('bal-3', 'bal çiçek'),
    textChunk('bal-4', 'bal'),
    textChunk('kovan-1', 'kovan çerçeve ana'),
    textChunk('kovan-2', 'kovan çerçeve'),
    textChunk('kovan-3', 'kovan ana'),
  ];

  it('keeps cosine similarities exactly when the latent space has full rank', () => {
    const lsa = buildLsaIndex(TOPICS, { ...ANALYZER, dimensions: 32, minSimilarity: 0 }).search('nektar ana');
    const tfidf = buildTfidfIndex(TOPICS, { ...ANALYZER, sublinearTf: true }).search('nektar ana');
    expect(ids(lsa)).toEqual(ids(tfidf));
    lsa.candidates.forEach((candidate, i) => expect(candidate.score).toBeCloseTo(tfidf.candidates[i]!.score, 8));
  });

  it('matches a chunk that shares no word with the query when dimensions are few', () => {
    const result = buildLsaIndex(TOPICS, { ...ANALYZER, dimensions: 2, minSimilarity: 0.2 }).search('nektar');
    expect(ids(result)).toContain('bal-4'); // only says "bal", which co-occurs with "nektar"
    expect(ids(result).some((id) => id.startsWith('kovan'))).toBe(false);
    expect(result.candidates[0]!.breakdown).toBeUndefined();
  });

  it('applies the similarity cut-off and is deterministic', () => {
    const options = { ...ANALYZER, dimensions: 2, minSimilarity: 0.9 };
    const a = buildLsaIndex(TOPICS, options).search('nektar');
    const b = buildLsaIndex(TOPICS, options).search('nektar');
    expect(a.candidates.map((c) => c.score)).toEqual(b.candidates.map((c) => c.score));
    for (const candidate of a.candidates) expect(candidate.score).toBeGreaterThanOrEqual(0.9);
  });

  it('reports rank, singular values and explained variance', () => {
    const index = buildLsaIndex(TOPICS, { ...ANALYZER, dimensions: 2, minSimilarity: 0 });
    expect(index.model.rank).toBe(2);
    expect(index.model.singularValues[0]).toBeGreaterThanOrEqual(index.model.singularValues[1]!);
    expect(index.model.explainedVariance).toBeGreaterThan(0.5);
    expect(index.model.explainedVariance).toBeLessThanOrEqual(1);
    expect(index.stats.documents).toBe(TOPICS.length);
  });

  it('handles an empty corpus and a query without known terms', () => {
    expect(buildLsaIndex([], { ...ANALYZER, dimensions: 8, minSimilarity: 0 }).search('bal').candidates).toEqual([]);
    expect(lsaRetriever.index(TOPICS, {}).search('bilinmeyen sözcük').candidates).toEqual([]);
  });
});

describe('hybrid retriever (reciprocal rank fusion)', () => {
  const [x, y, z] = [textChunk('x', 'x'), textChunk('y', 'y'), textChunk('z', 'z')];
  const list = (...chunks: (typeof x)[]): RetrievalResult => ({
    query: 'q',
    candidates: chunks.map((chunk, i) => ({ chunk, score: 10 - i, rank: i + 1 })),
  });

  it('fuses ranks with RRF, normalised so that first in every list scores 1 (hand-computed)', () => {
    const fused = reciprocalRankFusion('q', [], [list(x, y), list(y, z)], ['A', 'B'], 60);
    expect(ids(fused)).toEqual(['y', 'x', 'z']);
    expect(fused.candidates[0]!.score).toBeCloseTo((1 / 62 + 1 / 61) / (2 / 61), 12);
    expect(fused.candidates[1]!.score).toBeCloseTo(0.5, 12);
    expect(fused.candidates[2]!.score).toBeCloseTo(61 / 124, 12);
    expect(fused.candidates[1]!.fusion).toEqual([
      { retriever: 'A', rank: 1, score: 10, contribution: 0.5 },
      { retriever: 'B', rank: null, score: null, contribution: 0 },
    ]);
    expect(reciprocalRankFusion('q', [], [list(x), list(x)], ['A', 'B'], 60).candidates[0]!.score).toBeCloseTo(1, 12);
  });

  it('returns the union of both candidate lists', () => {
    const result = buildHybridIndex(CORPUS, { ...ANALYZER, rrfK: 60, dimensions: 4 }).search('bal');
    expect(ids(result)).toContain('d1');
    for (const candidate of result.candidates) expect(candidate.fusion).toHaveLength(2);
    expect(hybridRetriever.scoreScale?.max).toBe(1);
  });
});
