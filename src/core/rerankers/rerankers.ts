import type { Reranker } from '../components';
import { numberParam, resolveParams, type ParamSpec } from '../params';
import { analyze, type AnalyzerOptions } from '../text/analyze';
import type { RetrievalResult, ScoredChunk } from '../types';

/** Keeps the retriever's order; the default, so every run has a reranking stage. */
export const noReranker: Reranker = {
  id: 'none',
  label: 'Yok (getirim sırası korunur)',
  description: 'Adaylar getiricinin verdiği skor ve sırayla aynen sıralama aşamasına geçer.',
  implementation: 'real',
  params: [],
  rerank({ result }) {
    return result;
  },
};

export interface ProximityMatch {
  /** Distinct query terms found in the chunk. */
  readonly matched: number;
  /** Words in the smallest window that contains every matched term once; null when fewer than two matched. */
  readonly window: number | null;
  /** matched / window, in (0, 1]; 0 when fewer than two terms matched. */
  readonly proximity: number;
}

/**
 * Smallest window (in words) of `text` containing every distinct query term
 * that occurs in it: a sliding window over the merged position lists.
 */
export function proximityMatch(text: string, queryTerms: readonly string[], analyzer: AnalyzerOptions): ProximityMatch {
  const wanted = new Set(queryTerms);
  const positions = analyze(text, analyzer)
    .map((term, index) => ({ term: term.term, index }))
    .filter((entry) => wanted.has(entry.term));
  const matched = new Set(positions.map((entry) => entry.term)).size;
  if (matched < 2) return { matched, window: null, proximity: 0 };
  const inWindow = new Map<string, number>();
  let best = Infinity;
  let left = 0;
  for (let right = 0; right < positions.length; right += 1) {
    const term = positions[right]!.term;
    inWindow.set(term, (inWindow.get(term) ?? 0) + 1);
    while (inWindow.size === matched) {
      best = Math.min(best, positions[right]!.index - positions[left]!.index + 1);
      const leftTerm = positions[left]!.term;
      const count = inWindow.get(leftTerm)! - 1;
      if (count === 0) inWindow.delete(leftTerm);
      else inWindow.set(leftTerm, count);
      left += 1;
    }
  }
  return { matched, window: best, proximity: matched / best };
}

const PROXIMITY_PARAMS: readonly ParamSpec[] = [
  {
    kind: 'number',
    key: 'weight',
    label: 'Yakınlık ağırlığı',
    description:
      'Çarpan = 1 + ağırlık × yakınlık × kapsama. Yakınlık, eşleşen terimlerin birbirine ne kadar yakın geçtiğini (1: yan yana), kapsama sorgu terimlerinin ne kadarının parçada bulunduğunu ölçer. 0 sırayı değiştirmez.',
    min: 0,
    max: 2,
    step: 0.1,
    default: 0.5,
  },
];

/**
 * Term-proximity reranking: candidates whose matched query terms occur
 * close together are moved up. A small, explainable stand-in for the
 * neural cross-encoder rerankers used in production systems.
 */
export const proximityReranker: Reranker = {
  id: 'proximity',
  label: 'Terim yakınlığı',
  description:
    'Sorgu terimlerinin parçada birbirine ne kadar yakın geçtiğine bakar ve yakın geçtikleri parçaların skorunu artırır. Üretimde bu iş çoğunlukla soru ile parçayı birlikte okuyan bir sinir ağıyla (cross-encoder) yapılır; bu küçük ve açıklanabilir bir karşılığıdır.',
  implementation: 'simulation',
  params: PROXIMITY_PARAMS,
  rerank({ result, analyzer }, values): RetrievalResult {
    const weight = numberParam(resolveParams(PROXIMITY_PARAMS, values), 'weight');
    const queryTerms = result.queryTerms ?? [...new Set(analyze(result.query, analyzer).map((t) => t.term))];
    const rescored = result.candidates.map((candidate): Omit<ScoredChunk, 'rank'> & { order: number } => {
      const match = proximityMatch(candidate.chunk.text, queryTerms, analyzer);
      const coverage = queryTerms.length === 0 ? 0 : match.matched / queryTerms.length;
      const factor = 1 + weight * match.proximity * coverage;
      const note =
        match.window === null
          ? match.matched === 0
            ? 'Parçanın metninde sorgu terimi yok; çarpan 1.'
            : 'Yalnızca bir sorgu terimi eşleşti; yakınlık hesaplanmadı, çarpan 1.'
          : `${queryTerms.length} sorgu teriminden ${match.matched} tanesi ${match.window} sözcüklük bir pencerede geçiyor.`;
      return {
        chunk: candidate.chunk,
        score: candidate.score * factor,
        ...(candidate.breakdown ? { breakdown: candidate.breakdown } : {}),
        ...(candidate.fusion ? { fusion: candidate.fusion } : {}),
        rerank: { retrievalScore: candidate.score, retrievalRank: candidate.rank, factor, note },
        order: candidate.rank,
      };
    });
    rescored.sort((x, y) => y.score - x.score || x.order - y.order);
    return {
      ...result,
      candidates: rescored.map(({ order: _order, ...entry }, i) => ({ ...entry, rank: i + 1 })),
    };
  },
};
