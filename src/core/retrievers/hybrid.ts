import type { Retriever, RetrieverIndex } from '../components';
import { numberParam, resolveParams, type ParamSpec } from '../params';
import type { AnalyzerOptions } from '../text/analyze';
import type { Chunk, FusionPart, RetrievalResult, ScoredChunk } from '../types';
import { buildBm25Index } from './bm25';
import { buildLsaIndex } from './lsa';
import { ANALYZER_PARAMS, analyzerFromParams, distinctQueryTerms } from './vectors';

/**
 * Hybrid retrieval: lexical BM25 and dense LSA, fused with Reciprocal Rank
 * Fusion (Cormack, Clarke & Büttcher, 2009):
 *
 *   rrf(d) = Σ_lists 1 / (k + rank_list(d))       (missing from a list: 0)
 *
 * RRF uses ranks only, so the two retrievers' different score scales do not
 * matter. The score shown is rrf(d) divided by its maximum (rank 1 in every
 * list), so it lies in (0, 1] and 1 means "first in both lists".
 * BM25 and LSA run with their default settings and this retriever's text
 * analysis; candidates are the union of both candidate lists.
 */

const PARAMS: readonly ParamSpec[] = [
  {
    kind: 'number',
    key: 'rrfK',
    label: 'RRF sabiti (k)',
    description:
      'Sıralamadaki yerin ne kadar önemli olduğunu belirler. Küçük k ilk sıralara çok daha fazla ağırlık verir; büyük k (60 yaygın bir seçimdir) iki listeyi daha eşit karıştırır.',
    min: 1,
    max: 100,
    step: 1,
    default: 60,
  },
  {
    kind: 'number',
    key: 'dimensions',
    label: 'LSA boyut sayısı (r)',
    min: 4,
    max: 128,
    step: 4,
    default: 24,
  },
  ...ANALYZER_PARAMS,
];

export interface HybridOptions extends AnalyzerOptions {
  readonly rrfK: number;
  readonly dimensions: number;
}

export const HYBRID_PARTS = ['BM25', 'LSA'] as const;

/** Fuses ranked lists with RRF; exported for tests. */
export function reciprocalRankFusion(query: string, queryTerms: readonly string[], lists: readonly RetrievalResult[], names: readonly string[], k: number): RetrievalResult {
  const byChunk = new Map<string, { chunk: Chunk; parts: FusionPart[]; order: number }>();
  let order = 0;
  lists.forEach((list, l) => {
    for (const candidate of list.candidates) {
      let entry = byChunk.get(candidate.chunk.id);
      if (!entry) {
        entry = { chunk: candidate.chunk, parts: names.map((retriever) => ({ retriever, rank: null, score: null, contribution: 0 })), order: order++ };
        byChunk.set(candidate.chunk.id, entry);
      }
      entry.parts[l] = { retriever: names[l]!, rank: candidate.rank, score: candidate.score, contribution: 0 };
    }
  });
  const maximum = lists.length / (k + 1);
  const fused = [...byChunk.values()].map((entry) => {
    const parts = entry.parts.map((part) => ({ ...part, contribution: part.rank === null ? 0 : 1 / (k + part.rank) / maximum }));
    return { chunk: entry.chunk, score: parts.reduce((sum, part) => sum + part.contribution, 0), fusion: parts, order: entry.order };
  });
  fused.sort((x, y) => y.score - x.score || x.order - y.order);
  const candidates: ScoredChunk[] = fused.map(({ chunk, score, fusion }, i) => ({ chunk, score, fusion, rank: i + 1 }));
  return { query, queryTerms, candidates };
}

export function buildHybridIndex(chunks: readonly Chunk[], options: HybridOptions): RetrieverIndex {
  const lexical = buildBm25Index(chunks, { ...options, k1: 1.2, b: 0.75 });
  const dense = buildLsaIndex(chunks, { ...options, minSimilarity: 0.2 });
  return {
    stats: dense.stats,
    search(query) {
      const results = [lexical.search(query), dense.search(query)];
      return reciprocalRankFusion(query, distinctQueryTerms(query, options), results, HYBRID_PARTS, options.rrfK);
    },
  };
}

export const hybridRetriever: Retriever = {
  id: 'hybrid',
  label: 'Hibrit (BM25 + LSA, RRF)',
  description:
    'Sözcük tabanlı BM25 ile yoğun vektörlü LSA’yı birlikte çalıştırır ve iki sıralamayı Karşılıklı Sıra Birleştirme (RRF) ile birleştirir. Skorlar değil sıralar birleştirildiği için iki yöntemin farklı ölçekleri sorun olmaz. Skor 0–1 arasıdır; 1, parçanın iki listede de birinci olduğu anlamına gelir.',
  implementation: 'real',
  params: PARAMS,
  scoreScale: { max: 1, step: 0.01, defaultMinScore: 0.5 },
  index(chunks, values) {
    const p = resolveParams(PARAMS, values);
    return buildHybridIndex(chunks, {
      ...analyzerFromParams(p),
      rrfK: numberParam(p, 'rrfK'),
      dimensions: numberParam(p, 'dimensions'),
    });
  },
};
