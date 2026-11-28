import { numberParam, resolveParams, type ParamSpec, type ParamValues } from '../params';
import type { CoreRegistries, Registry } from '../registry';

export interface ComponentChoice {
  readonly id: string;
  readonly params: ParamValues;
}

/** Everything that determines a run. Plain data, so it can be serialised (e.g. into a link). */
export interface PipelineConfig {
  readonly chunker: ComponentChoice;
  readonly retriever: ComponentChoice;
  /** Number of results put forward to the user. */
  readonly k: number;
  /** "Yeterli bilgi yok" threshold: abstain when the best score is below it. */
  readonly minScore: number;
  /** Share of an evidence span a chunk must contain to count as covering it. */
  readonly minCoverage: number;
}

export const PIPELINE_PARAMS: readonly ParamSpec[] = [
  {
    kind: 'number',
    key: 'k',
    label: 'k (gösterilen sonuç sayısı)',
    description: 'Sistemin kullanıcıya sunduğu ilk sonuç sayısı. Recall@k ve nDCG@k bu k ile hesaplanır.',
    min: 1,
    max: 20,
    step: 1,
    default: 5,
  },
  {
    kind: 'number',
    key: 'minScore',
    label: '“Yeterli bilgi yok” eşiği',
    description:
      'En iyi adayın skoru bu değerin altındaysa sistem hiç parça sunmaz ve “yeterli bilgi yok” der. Basit bir skor eşiğidir ve hatasız değildir: sözcük tabanlı aramada cevabı olmayan bir soru da kaynaklarla sözcük paylaşıp yüksek skor alabilir. Skorun ölçeği getirim yöntemine ve ayarlarına göre değişir.',
    min: 0,
    max: 20,
    step: 0.1,
    default: 3,
  },
  {
    kind: 'number',
    key: 'minCoverage',
    label: 'Yeterli kapsama oranı',
    description:
      'Bir parçanın bir kanıtı içerdiği sayılması için kanıt aralığının en az bu oranını kapsaması gerekir. Altında kalan kanıtlar “kesilmiş” sayılır.',
    min: 0.5,
    max: 1,
    step: 0.05,
    default: 0.8,
  },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function resolveChoice<T extends { readonly id: string; readonly params: readonly ParamSpec[] }>(
  registry: Registry<T>,
  value: unknown,
): ComponentChoice {
  const [fallback] = registry.list();
  if (!fallback) throw new Error(`No ${registry.kind} is registered`);
  const requestedId = isRecord(value) && typeof value.id === 'string' ? value.id : undefined;
  const component = (requestedId !== undefined ? registry.get(requestedId) : undefined) ?? fallback;
  const params = isRecord(value) && isRecord(value.params) ? value.params : {};
  return { id: component.id, params: resolveParams(component.params, params) };
}

/**
 * Turns any input (a partial object, data from a shared link, garbage) into
 * a complete, valid configuration. Unknown component ids fall back to the
 * first registered component; parameters are repaired by resolveParams.
 */
export function resolveConfig(registries: CoreRegistries, input: unknown = {}): PipelineConfig {
  const raw = isRecord(input) ? input : {};
  const settings = resolveParams(PIPELINE_PARAMS, raw);
  return {
    chunker: resolveChoice(registries.chunkers, raw.chunker),
    retriever: resolveChoice(registries.retrievers, raw.retriever),
    k: numberParam(settings, 'k'),
    minScore: numberParam(settings, 'minScore'),
    minCoverage: numberParam(settings, 'minCoverage'),
  };
}
