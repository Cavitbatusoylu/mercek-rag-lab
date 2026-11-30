import type { Retriever, RetrieverIndex } from '../components';
import { booleanParam, resolveParams, type ParamSpec } from '../params';
import type { AnalyzerOptions } from '../text/analyze';
import type { Chunk, ScoredChunk, TermContribution } from '../types';
import {
  ANALYZER_PARAMS,
  analyzerFromParams,
  buildTfidfModel,
  countTerms,
  distinctQueryTerms,
  queryVector,
} from './vectors';

/**
 * TF-IDF vector space retrieval with cosine similarity (Salton's vector
 * space model), written from scratch.
 *
 *   w(t, d)  = tf(t, d) · idf(t)            (tf → 1 + ln tf when sublinear)
 *   idf(t)   = ln((1 + N) / (1 + df(t))) + 1
 *   score    = cos(q, d) = Σ_t w(t, q) · w(t, d) / (‖q‖ · ‖d‖)
 *
 * Scores lie in [0, 1]. A chunk is a candidate when it shares at least one
 * term with the query (cosine > 0), so the candidate set equals BM25's and
 * only the ordering differs. The per-term breakdown sums to the cosine.
 */

const PARAMS: readonly ParamSpec[] = [
  {
    kind: 'boolean',
    key: 'sublinearTf',
    label: 'Alt doğrusal terim sıklığı (1 + ln tf)',
    description: 'Açıkken bir terimin on kez geçmesi on kat değil, yaklaşık 3,3 kat ağırlık verir; tekrar eden sözcüklerin baskınlığı azalır.',
    default: true,
  },
  ...ANALYZER_PARAMS,
];

export interface TfidfOptions extends AnalyzerOptions {
  readonly sublinearTf: boolean;
}

export function buildTfidfIndex(chunks: readonly Chunk[], options: TfidfOptions): RetrieverIndex {
  const model = buildTfidfModel(chunks, options, options.sublinearTf);
  return {
    stats: { documents: chunks.length, averageTerms: model.averageTerms, vocabularySize: model.vocabulary.size },
    search(query) {
      const queryTerms = distinctQueryTerms(query, options);
      const q = queryVector(model, countTerms(query, options));
      const weightOf = new Map<number, number>();
      q.ids.forEach((id, i) => weightOf.set(id, q.values[i]!));
      const scored: Omit<ScoredChunk, 'rank'>[] = [];
      chunks.forEach((chunk, i) => {
        const vector = model.vectors[i]!;
        const counts = model.counts[i]!;
        const breakdown: TermContribution[] = [];
        for (const term of queryTerms) {
          const id = model.vocabulary.get(term);
          const tf = counts.get(term);
          if (id === undefined || !tf) continue;
          const position = vector.ids.indexOf(id);
          const contribution = (weightOf.get(id) ?? 0) * (position >= 0 ? vector.values[position]! : 0);
          if (contribution > 0) breakdown.push({ term, tf, idf: model.idf[id]!, contribution });
        }
        const score = breakdown.reduce((sum, part) => sum + part.contribution, 0);
        if (score > 0) scored.push({ chunk, score, breakdown });
      });
      scored.sort((x, y) => y.score - x.score);
      return { query, queryTerms, candidates: scored.map((entry, i) => ({ ...entry, rank: i + 1 })) };
    },
  };
}

export const tfidfRetriever: Retriever = {
  id: 'tfidf',
  label: 'TF-IDF vektör (kosinüs)',
  description:
    'Her parça ve sorgu, terim ağırlıklarından oluşan bir vektöre çevrilir; skor iki vektör arasındaki açının kosinüsüdür (0–1). BM25 gibi sözcük eşleşmesine dayanır, ama uzunluğu vektör normuyla dengeler ve skorları karşılaştırılabilir bir ölçeğe koyar.',
  implementation: 'real',
  params: PARAMS,
  scoreScale: { max: 1, step: 0.01, defaultMinScore: 0.1 },
  index(chunks, values) {
    const p = resolveParams(PARAMS, values);
    return buildTfidfIndex(chunks, { ...analyzerFromParams(p), sublinearTf: booleanParam(p, 'sublinearTf') });
  },
};
