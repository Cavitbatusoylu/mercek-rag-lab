import type { ParamSpec, ParamValues } from '../params';
import { booleanParam, stringParam } from '../params';
import { analyze, type AnalyzerOptions } from '../text/analyze';
import type { CasingMode } from '../text/normalize';
import { STEMMER_DISCLAIMER } from '../text/stem';
import type { Chunk } from '../types';

/**
 * Shared pieces of the vector retrievers (TF-IDF, LSA, hybrid): the text
 * analysis settings every retriever exposes, and sparse TF-IDF vectors.
 */

/** Analysis settings, identical for every retriever so results stay comparable. */
export const ANALYZER_PARAMS: readonly ParamSpec[] = [
  {
    kind: 'select',
    key: 'casing',
    label: 'Küçük harfe çevirme',
    options: [
      { value: 'turkish', label: 'Türkçe (İ→i, I→ı)' },
      { value: 'naive', label: 'Varsayılan JavaScript (Türkçe için hatalı)' },
      { value: 'none', label: 'Kapalı' },
    ],
    default: 'turkish',
  },
  {
    kind: 'boolean',
    key: 'foldDiacritics',
    label: 'Aksan katlama (ş→s, ç→c, ğ→g, ı→i, ö→o, ü→u)',
    default: false,
  },
  {
    kind: 'boolean',
    key: 'stemming',
    label: 'Ek kırpma',
    description: STEMMER_DISCLAIMER,
    default: false,
  },
];

/** Reads the analysis settings from resolved parameters. */
export function analyzerFromParams(values: ParamValues): AnalyzerOptions {
  return {
    casing: stringParam(values, 'casing') as CasingMode,
    foldDiacritics: booleanParam(values, 'foldDiacritics'),
    stemming: booleanParam(values, 'stemming'),
  };
}

/** The text a retriever indexes for a chunk: its context prefix (if any), then its text. */
export function indexedText(chunk: Chunk): string {
  return chunk.contextPrefix ? `${chunk.contextPrefix}\n${chunk.text}` : chunk.text;
}

export function countTerms(text: string, options: AnalyzerOptions): Map<string, number> {
  const counts = new Map<string, number>();
  for (const { term } of analyze(text, options)) counts.set(term, (counts.get(term) ?? 0) + 1);
  return counts;
}

/** A sparse vector: parallel arrays of term ids and weights, ids ascending. */
export interface SparseVector {
  readonly ids: Int32Array;
  readonly values: Float64Array;
}

export interface TfidfModel {
  /** Term → column id. */
  readonly vocabulary: ReadonlyMap<string, number>;
  /** idf per column id. */
  readonly idf: Float64Array;
  /** Number of chunks containing each column's term. */
  readonly documentFrequency: Int32Array;
  /** Raw term counts per chunk (for explanations). */
  readonly counts: readonly ReadonlyMap<string, number>[];
  /** L2-normalised TF-IDF vector per chunk (empty for a chunk without terms). */
  readonly vectors: readonly SparseVector[];
  readonly averageTerms: number;
  readonly sublinearTf: boolean;
}

/**
 * Smoothed idf, as in scikit-learn: ln((1 + N) / (1 + df)) + 1. Always ≥ 1,
 * so a term that occurs in every chunk still counts a little.
 */
export function smoothIdf(totalDocuments: number, documentFrequency: number): number {
  return Math.log((1 + totalDocuments) / (1 + documentFrequency)) + 1;
}

export function tfWeight(tf: number, sublinear: boolean): number {
  return sublinear ? 1 + Math.log(tf) : tf;
}

function normalise(entries: [number, number][]): SparseVector {
  entries.sort((x, y) => x[0] - y[0]);
  const norm = Math.sqrt(entries.reduce((sum, [, value]) => sum + value * value, 0));
  const ids = new Int32Array(entries.length);
  const values = new Float64Array(entries.length);
  entries.forEach(([id, value], i) => {
    ids[i] = id;
    values[i] = norm === 0 ? 0 : value / norm;
  });
  return { ids, values };
}

export function buildTfidfModel(chunks: readonly Chunk[], options: AnalyzerOptions, sublinearTf: boolean): TfidfModel {
  const counts = chunks.map((chunk) => countTerms(indexedText(chunk), options));
  const vocabulary = new Map<string, number>();
  const df: number[] = [];
  let totalTerms = 0;
  for (const chunkCounts of counts) {
    for (const [term, n] of chunkCounts) {
      totalTerms += n;
      let id = vocabulary.get(term);
      if (id === undefined) {
        id = vocabulary.size;
        vocabulary.set(term, id);
        df.push(0);
      }
      df[id]! += 1;
    }
  }
  const idf = new Float64Array(df.length);
  df.forEach((value, id) => {
    idf[id] = smoothIdf(chunks.length, value);
  });
  const vectors = counts.map((chunkCounts) =>
    normalise([...chunkCounts].map(([term, tf]) => {
      const id = vocabulary.get(term)!;
      return [id, tfWeight(tf, sublinearTf) * idf[id]!];
    })),
  );
  return {
    vocabulary,
    idf,
    documentFrequency: Int32Array.from(df),
    counts,
    vectors,
    averageTerms: chunks.length === 0 ? 0 : totalTerms / chunks.length,
    sublinearTf,
  };
}

/** The query as a normalised TF-IDF vector; terms unknown to the corpus are dropped. */
export function queryVector(model: TfidfModel, queryCounts: ReadonlyMap<string, number>): SparseVector {
  const entries: [number, number][] = [];
  for (const [term, tf] of queryCounts) {
    const id = model.vocabulary.get(term);
    if (id !== undefined) entries.push([id, tfWeight(tf, model.sublinearTf) * model.idf[id]!]);
  }
  return normalise(entries);
}

/** Dot product of two sparse vectors with ascending ids. */
export function sparseDot(a: SparseVector, b: SparseVector): number {
  let i = 0;
  let j = 0;
  let sum = 0;
  while (i < a.ids.length && j < b.ids.length) {
    const x = a.ids[i]!;
    const y = b.ids[j]!;
    if (x === y) {
      sum += a.values[i]! * b.values[j]!;
      i += 1;
      j += 1;
    } else if (x < y) i += 1;
    else j += 1;
  }
  return sum;
}

/** Distinct query terms in first-occurrence order, as every retriever reports them. */
export function distinctQueryTerms(query: string, options: AnalyzerOptions): string[] {
  return [...new Set(analyze(query, options).map((t) => t.term))];
}
