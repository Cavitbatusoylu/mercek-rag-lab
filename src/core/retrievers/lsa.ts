import type { IndexStats, Retriever, RetrieverIndex } from '../components';
import { numberParam, resolveParams, type ParamSpec } from '../params';
import type { AnalyzerOptions } from '../text/analyze';
import type { Chunk, ScoredChunk } from '../types';
import { dot, gaussian, mulberry32, norm, orthonormalize, symmetricEigen } from './linalg';
import {
  ANALYZER_PARAMS,
  analyzerFromParams,
  buildTfidfModel,
  countTerms,
  distinctQueryTerms,
  queryVector,
  type SparseVector,
} from './vectors';

/**
 * Latent Semantic Analysis (Deerwester et al., 1990): dense vectors learned
 * from the corpus itself, without downloading a model.
 *
 *   1. Build the chunk × term TF-IDF matrix A (rows L2-normalised).
 *   2. Take its truncated SVD A ≈ U_r Σ_r V_rᵀ with a randomized algorithm
 *      (Halko, Martinsson & Tropp, 2011): Gaussian sketch, two power
 *      iterations, then an exact eigen-decomposition of the small matrix.
 *   3. A chunk's embedding is its row projected onto the r latent
 *      dimensions (a·V_r); the query is projected the same way.
 *   4. Score = cosine similarity of the two embeddings, in [−1, 1].
 *
 * Terms that often occur together end up close in the latent space, so a
 * chunk can match a query it shares no word with. Every chunk gets a score,
 * so chunks below `minSimilarity` are not candidates (see RetrievalResult).
 * The random sketch uses a fixed seed: the same corpus always gives the
 * same embeddings.
 */

const SEED = 20251130;
const OVERSAMPLING = 8;
const POWER_ITERATIONS = 2;

const PARAMS: readonly ParamSpec[] = [
  {
    kind: 'number',
    key: 'dimensions',
    label: 'Boyut sayısı (r)',
    description:
      'Gizli uzayın boyutu. Küçük r benzer terimleri daha çok birleştirir (daha “anlamsal”, daha bulanık); büyük r sözcük eşleşmesine yaklaşır. Parça sayısından büyük olamaz.',
    min: 4,
    max: 128,
    step: 4,
    default: 24,
  },
  {
    kind: 'number',
    key: 'minSimilarity',
    label: 'Aday eşiği (en düşük benzerlik)',
    description:
      'Yoğun vektörlerde her parçanın bir skoru vardır. Benzerliği bu değerin altındaki parçalar aday sayılmaz; böylece “hiç getirilmedi” ile “sıralamada düştü” ayrımı korunur.',
    min: 0,
    max: 0.9,
    step: 0.05,
    default: 0.2,
  },
  ...ANALYZER_PARAMS,
];

export interface LsaOptions extends AnalyzerOptions {
  readonly dimensions: number;
  readonly minSimilarity: number;
}

export interface LsaModel {
  /** Number of latent dimensions actually used (≤ requested, ≤ rank of A). */
  readonly rank: number;
  /** Singular values, largest first. */
  readonly singularValues: Float64Array;
  /** Share of the matrix's squared Frobenius norm the kept dimensions explain (0–1). */
  readonly explainedVariance: number;
  /** Embedding of each chunk (length = rank). */
  readonly embeddings: readonly Float64Array[];
  embed(vector: SparseVector): Float64Array;
}

/** out[c] = A · columns[c], where A's rows are `rows` (sparse) and columns have length V. */
function multiply(rows: readonly SparseVector[], columns: readonly Float64Array[]): Float64Array[] {
  const out = columns.map(() => new Float64Array(rows.length));
  rows.forEach((row, i) => {
    for (let z = 0; z < row.ids.length; z += 1) {
      const j = row.ids[z]!;
      const value = row.values[z]!;
      for (let c = 0; c < columns.length; c += 1) out[c]![i]! += value * columns[c]![j]!;
    }
  });
  return out;
}

/** out[c] = Aᵀ · columns[c], where columns have length n (one entry per row of A). */
function multiplyTransposed(rows: readonly SparseVector[], columns: readonly Float64Array[], width: number): Float64Array[] {
  const out = columns.map(() => new Float64Array(width));
  rows.forEach((row, i) => {
    for (let z = 0; z < row.ids.length; z += 1) {
      const j = row.ids[z]!;
      const value = row.values[z]!;
      for (let c = 0; c < columns.length; c += 1) out[c]![j]! += value * columns[c]![i]!;
    }
  });
  return out;
}

/** Truncated SVD of the sparse matrix with the given rows; returns the projection model. */
export function fitLsa(rows: readonly SparseVector[], vocabularySize: number, dimensions: number): LsaModel {
  const n = rows.length;
  const width = Math.min(dimensions + OVERSAMPLING, n, vocabularySize);
  const empty: LsaModel = {
    rank: 0,
    singularValues: new Float64Array(0),
    explainedVariance: 0,
    embeddings: rows.map(() => new Float64Array(0)),
    embed: () => new Float64Array(0),
  };
  if (width === 0) return empty;

  const normal = gaussian(mulberry32(SEED));
  const sketch = Array.from({ length: width }, () => {
    const column = new Float64Array(vocabularySize);
    for (let j = 0; j < vocabularySize; j += 1) column[j] = normal();
    return column;
  });
  let range = multiply(rows, sketch);
  orthonormalize(range);
  for (let iteration = 0; iteration < POWER_ITERATIONS; iteration += 1) {
    const back = multiplyTransposed(rows, range, vocabularySize);
    orthonormalize(back);
    range = multiply(rows, back);
    orthonormalize(range);
  }
  // B = Qᵀ A, stored as its transpose Z = Aᵀ Q (vocabularySize × width).
  const z = multiplyTransposed(rows, range, vocabularySize);
  const gram = z.map((x) => Float64Array.from(z.map((y) => dot(x, y))));
  const eigen = symmetricEigen(gram);

  const total = rows.reduce((sum, row) => sum + row.values.reduce((s, v) => s + v * v, 0), 0);
  const largest = eigen.values[0] ?? 0;
  const kept: number[] = [];
  for (let k = 0; k < Math.min(dimensions, eigen.values.length); k += 1) {
    if (eigen.values[k]! > Math.max(1e-12, largest * 1e-10)) kept.push(k);
  }
  if (kept.length === 0) return empty;

  // V_r columns: Z · w_k / σ_k (unit-length right singular vectors).
  const basis = kept.map((k) => {
    const sigma = Math.sqrt(eigen.values[k]!);
    const w = eigen.vectors[k]!;
    const column = new Float64Array(vocabularySize);
    for (let c = 0; c < width; c += 1) {
      const weight = w[c]! / sigma;
      if (weight !== 0) for (let j = 0; j < vocabularySize; j += 1) column[j]! += weight * z[c]![j]!;
    }
    return column;
  });
  const embed = (vector: SparseVector): Float64Array => {
    const out = new Float64Array(basis.length);
    for (let z2 = 0; z2 < vector.ids.length; z2 += 1) {
      const j = vector.ids[z2]!;
      const value = vector.values[z2]!;
      for (let k = 0; k < basis.length; k += 1) out[k]! += value * basis[k]![j]!;
    }
    return out;
  };
  const singularValues = Float64Array.from(kept.map((k) => Math.sqrt(eigen.values[k]!)));
  const captured = kept.reduce((sum, k) => sum + eigen.values[k]!, 0);
  return {
    rank: kept.length,
    singularValues,
    explainedVariance: total === 0 ? 0 : Math.min(1, captured / total),
    embeddings: rows.map(embed),
    embed,
  };
}

export function cosine(a: Float64Array, b: Float64Array): number {
  const denominator = norm(a) * norm(b);
  return denominator === 0 ? 0 : dot(a, b) / denominator;
}

export interface LsaIndex extends RetrieverIndex {
  readonly model: LsaModel;
  readonly stats: IndexStats;
}

export function buildLsaIndex(chunks: readonly Chunk[], options: LsaOptions): LsaIndex {
  const tfidf = buildTfidfModel(chunks, options, true);
  const model = fitLsa(tfidf.vectors, tfidf.vocabulary.size, options.dimensions);
  return {
    model,
    stats: { documents: chunks.length, averageTerms: tfidf.averageTerms, vocabularySize: tfidf.vocabulary.size },
    search(query) {
      const queryTerms = distinctQueryTerms(query, options);
      const embedded = model.embed(queryVector(tfidf, countTerms(query, options)));
      const scored: Omit<ScoredChunk, 'rank'>[] = [];
      chunks.forEach((chunk, i) => {
        const score = cosine(embedded, model.embeddings[i]!);
        // Rounding noise can leave a tiny positive cosine for an unrelated chunk.
        if (score > 1e-9 && score >= options.minSimilarity) scored.push({ chunk, score });
      });
      scored.sort((x, y) => y.score - x.score);
      return { query, queryTerms, candidates: scored.map((entry, i) => ({ ...entry, rank: i + 1 })) };
    },
  };
}

export const lsaRetriever: Retriever = {
  id: 'lsa',
  label: 'LSA yoğun vektör (gizli anlam)',
  description:
    'Parça × terim matrisinin tekil değer ayrışımıyla (SVD) her parçaya küçük, yoğun bir vektör (embedding) öğrenir; skor sorgu vektörüyle kosinüs benzerliğidir. Birlikte geçen terimler yakınlaştığı için ortak sözcük olmadan da eşleşme bulabilir. Vektörler indirilen bir modelden değil, bu belgelerden öğrenilir.',
  implementation: 'real',
  params: PARAMS,
  scoreScale: { max: 1, step: 0.01, defaultMinScore: 0.5 },
  index(chunks, values) {
    const p = resolveParams(PARAMS, values);
    return buildLsaIndex(chunks, {
      ...analyzerFromParams(p),
      dimensions: numberParam(p, 'dimensions'),
      minSimilarity: numberParam(p, 'minSimilarity'),
    });
  },
};
