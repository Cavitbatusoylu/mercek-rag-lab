import type { Retriever, RetrieverIndex } from '../components';
import { booleanParam, numberParam, resolveParams, stringParam, type ParamSpec } from '../params';
import { analyze, type AnalyzerOptions } from '../text/analyze';
import type { CasingMode } from '../text/normalize';
import { STEMMER_DISCLAIMER } from '../text/stem';
import type { Chunk, ScoredChunk, TermContribution } from '../types';

/**
 * Okapi BM25, written from scratch.
 *
 *   score(q, d) = Σ_{t ∈ q} idf(t) · tf(t, d) · (k1 + 1) / (tf(t, d) + k1 · (1 − b + b · |d| / avgdl))
 *   idf(t)      = ln(1 + (N − df(t) + 0.5) / (df(t) + 0.5))
 *
 * N is the number of chunks, df(t) the number of chunks containing t, |d|
 * the number of terms in the chunk and avgdl the mean of |d|. This idf form
 * (as in Lucene) is never negative. Each distinct query term counts once.
 * A chunk's indexed text is its contextPrefix (if any) followed by its text.
 */

const PARAMS: readonly ParamSpec[] = [
  {
    kind: 'number',
    key: 'k1',
    label: 'k1 (terim sıklığı doygunluğu)',
    description: 'Bir terimin parçada tekrar etmesinin skoru ne kadar artırabileceğini belirler. 0 tekrarı tamamen yok sayar.',
    min: 0,
    max: 3,
    step: 0.1,
    default: 1.2,
  },
  {
    kind: 'number',
    key: 'b',
    label: 'b (uzunluk normalizasyonu)',
    description: '1 iken uzun parçalar tam olarak cezalandırılır, 0 iken parça uzunluğu hesaba katılmaz.',
    min: 0,
    max: 1,
    step: 0.05,
    default: 0.75,
  },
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

export interface Bm25Options extends AnalyzerOptions {
  readonly k1: number;
  readonly b: number;
}

export function idf(totalDocuments: number, documentFrequency: number): number {
  return Math.log(1 + (totalDocuments - documentFrequency + 0.5) / (documentFrequency + 0.5));
}

export function buildBm25Index(chunks: readonly Chunk[], options: Bm25Options): RetrieverIndex {
  const termFrequencies = chunks.map((chunk) => {
    const indexed = chunk.contextPrefix ? `${chunk.contextPrefix}\n${chunk.text}` : chunk.text;
    const counts = new Map<string, number>();
    for (const { term } of analyze(indexed, options)) counts.set(term, (counts.get(term) ?? 0) + 1);
    return counts;
  });
  const lengths = termFrequencies.map((counts) => [...counts.values()].reduce((sum, n) => sum + n, 0));
  const totalDocuments = chunks.length;
  const averageLength = totalDocuments === 0 ? 0 : lengths.reduce((sum, n) => sum + n, 0) / totalDocuments;
  const documentFrequency = new Map<string, number>();
  for (const counts of termFrequencies) {
    for (const term of counts.keys()) documentFrequency.set(term, (documentFrequency.get(term) ?? 0) + 1);
  }

  return {
    stats: { documents: totalDocuments, averageTerms: averageLength, vocabularySize: documentFrequency.size },
    search(query) {
      const queryTerms = [...new Set(analyze(query, options).map((t) => t.term))];
      const scored: Omit<ScoredChunk, 'rank'>[] = [];
      chunks.forEach((chunk, i) => {
        const counts = termFrequencies[i]!;
        const lengthRatio = averageLength === 0 ? 0 : lengths[i]! / averageLength;
        const breakdown: TermContribution[] = [];
        for (const term of queryTerms) {
          const tf = counts.get(term);
          if (!tf) continue;
          const termIdf = idf(totalDocuments, documentFrequency.get(term)!);
          const saturation = (tf * (options.k1 + 1)) / (tf + options.k1 * (1 - options.b + options.b * lengthRatio));
          breakdown.push({ term, tf, idf: termIdf, contribution: termIdf * saturation });
        }
        const score = breakdown.reduce((sum, part) => sum + part.contribution, 0);
        if (score > 0) scored.push({ chunk, score, breakdown });
      });
      // Array.prototype.sort is stable, so equal scores keep source order.
      scored.sort((x, y) => y.score - x.score);
      return {
        query,
        queryTerms,
        candidates: scored.map((entry, i) => ({ ...entry, rank: i + 1 })),
      };
    },
  };
}

export const bm25Retriever: Retriever = {
  id: 'bm25',
  label: 'BM25',
  description:
    'Sözcük eşleşmesine dayalı klasik arama. Sorgudaki terimlerin parçada kaç kez geçtiğini, bütün parçalarda ne kadar nadir olduğunu ve parçanın uzunluğunu birlikte puanlar. Anlam benzerliğini bilmez: aynı şeyi farklı sözcüklerle soran bir soru eşleşmeyebilir.',
  implementation: 'real',
  params: PARAMS,
  index(chunks, values) {
    const p = resolveParams(PARAMS, values);
    return buildBm25Index(chunks, {
      k1: numberParam(p, 'k1'),
      b: numberParam(p, 'b'),
      casing: stringParam(p, 'casing') as CasingMode,
      foldDiacritics: booleanParam(p, 'foldDiacritics'),
      stemming: booleanParam(p, 'stemming'),
    });
  },
};
