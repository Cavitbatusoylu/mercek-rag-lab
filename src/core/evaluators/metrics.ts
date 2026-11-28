import type { EvaluationInput, Evaluator } from '../components';
import { numberParam, resolveParams, type ParamSpec } from '../params';

/**
 * Ranking metrics over relevance grades (see EvaluationInput). Each returns
 * null when it is undefined, i.e. when no relevant item exists (for example
 * a question whose answer is not in the sources). Null must be shown as
 * "tanımsız" and left out of averages, never treated as 0.
 */

/**
 * Every relevant item in the ranking must be one of the relevant items that
 * exist: the positive gains of `gains` must form a sub-multiset of
 * `relevantGains`. This also guarantees nDCG ≤ 1.
 */
function assertConsistent({ gains, relevantGains }: EvaluationInput): void {
  for (const gain of [...gains, ...relevantGains]) {
    if (!Number.isFinite(gain) || gain < 0) throw new RangeError(`Relevance grades must be finite and ≥ 0, got ${gain}`);
  }
  const available = new Map<number, number>();
  for (const gain of relevantGains) if (gain > 0) available.set(gain, (available.get(gain) ?? 0) + 1);
  for (const gain of gains) {
    if (gain === 0) continue;
    const left = available.get(gain) ?? 0;
    if (left === 0) {
      throw new RangeError(`Ranking contains a relevant item with grade ${gain} that is not among the relevant items`);
    }
    available.set(gain, left - 1);
  }
}

/** Share of all relevant items that appear in the top k. */
export function recallAtK(input: EvaluationInput, k: number): number | null {
  assertConsistent(input);
  const relevant = input.relevantGains.filter((gain) => gain > 0).length;
  if (relevant === 0) return null;
  const found = input.gains.slice(0, k).filter((gain) => gain > 0).length;
  return found / relevant;
}

/** 1 / rank of the first relevant item in the whole ranking; 0 if none is retrieved. */
export function reciprocalRank(input: EvaluationInput): number | null {
  assertConsistent(input);
  if (!input.relevantGains.some((gain) => gain > 0)) return null;
  const index = input.gains.findIndex((gain) => gain > 0);
  return index === -1 ? 0 : 1 / (index + 1);
}

/** Discounted cumulative gain with linear gains: Σ_{i=1..k} g_i / log2(i + 1). */
export function dcgAtK(gains: readonly number[], k: number): number {
  return gains.slice(0, k).reduce((sum, gain, i) => sum + gain / Math.log2(i + 2), 0);
}

/** DCG@k divided by the DCG@k of the ideal ordering of all relevant items. */
export function ndcgAtK(input: EvaluationInput, k: number): number | null {
  assertConsistent(input);
  const ideal = dcgAtK([...input.relevantGains].sort((a, b) => b - a), k);
  if (ideal === 0) return null;
  return dcgAtK(input.gains, k) / ideal;
}

/** Mean of the defined values; null if none is defined. */
export function meanOfDefined(values: readonly (number | null)[]): number | null {
  const defined = values.filter((value): value is number => value !== null);
  return defined.length === 0 ? null : defined.reduce((sum, value) => sum + value, 0) / defined.length;
}

const K_PARAM: ParamSpec = {
  kind: 'number',
  key: 'k',
  label: 'k (değerlendirilen ilk sonuç sayısı)',
  min: 1,
  max: 20,
  step: 1,
  default: 5,
};

export const recallEvaluator: Evaluator = {
  id: 'recall-at-k',
  label: 'Recall@k',
  description:
    'İlgili parçaların ne kadarının ilk k sonuç içinde bulunduğu. 1, ilgili parçaların hepsinin ilk k sonuçta olduğu anlamına gelir; sıralamanın kendisine bakmaz. Örtüşen parçalarda aynı kanıtı iki parça kapsayabilir; ikisi de ilgili sayılır, bu yüzden kanıt bulunduğu hâlde Recall 1’in altında kalabilir.',
  implementation: 'real',
  params: [K_PARAM],
  evaluate(input, values) {
    return recallAtK(input, numberParam(resolveParams([K_PARAM], values), 'k'));
  },
};

export const mrrEvaluator: Evaluator = {
  id: 'mrr',
  label: 'MRR',
  description:
    'İlk ilgili parçanın sırasının tersi (1/sıra), sorular üzerinden ortalaması alınır. İlk ilgili sonuç birinci sıradaysa 1, ikinci sıradaysa 0,5 olur; hiç getirilmemişse 0. k ile sınırlı değildir: ilk k sonucun dışında kalan ilgili parçayı da sayar, böylece ne kadar aşağıda kaldığını gösterir.',
  implementation: 'real',
  params: [],
  evaluate: (input) => reciprocalRank(input),
};

export const ndcgEvaluator: Evaluator = {
  id: 'ndcg-at-k',
  label: 'nDCG@k',
  description:
    'İlk k sonucun sıralama kalitesi: ilgili parçalar ne kadar üstteyse o kadar yüksek. Alaka derecesi kısmi olabilir (parça kanıtın bir kısmını kapsıyorsa). İdeal sıralamaya göre 0 ile 1 arasında ölçeklenir.',
  implementation: 'real',
  params: [K_PARAM],
  evaluate(input, values) {
    return ndcgAtK(input, numberParam(resolveParams([K_PARAM], values), 'k'));
  },
};
