import { PIPELINE_PARAMS, resolveConfig, type ComponentChoice, type PipelineConfig } from '../core/pipeline/config';
import type { ParamSpec, ParamValue } from '../core/params';
import type { CoreRegistries, Registry } from '../core/registry';

/**
 * Reads and writes a pipeline configuration as URL query parameters, so a
 * lab state can be shared as a link:
 *
 *   ch=structural&ch.maxChars=1200&rt=bm25&rt.k1=1.2&rr=none&gen=extractive&gen.maxSentences=2&k=5&minScore=3&minCoverage=0.8
 *
 * Every value is written (not only non-defaults), so a link reproduces the
 * same run even if a default changes later. A prefix ("a.", "b.") lets
 * several configurations share one URL. Reading never fails: unknown ids,
 * malformed numbers and out-of-range values are repaired by resolveConfig.
 */

const CHUNKER = 'ch';
const RETRIEVER = 'rt';
const RERANKER = 'rr';
const GENERATOR = 'gen';

function formatValue(value: ParamValue): string {
  if (typeof value === 'boolean') return value ? '1' : '0';
  return String(value);
}

function parseValue(spec: ParamSpec, raw: string): ParamValue | undefined {
  switch (spec.kind) {
    case 'number': {
      if (raw.trim() === '') return undefined;
      const value = Number(raw);
      return Number.isFinite(value) ? value : undefined;
    }
    case 'boolean':
      if (raw === '1' || raw === 'true') return true;
      if (raw === '0' || raw === 'false') return false;
      return undefined;
    case 'select':
      return raw;
  }
}

function writeChoice(params: URLSearchParams, key: string, choice: ComponentChoice): void {
  params.set(key, choice.id);
  for (const [param, value] of Object.entries(choice.params)) params.set(`${key}.${param}`, formatValue(value));
}

export function writeConfig(params: URLSearchParams, config: PipelineConfig, prefix = ''): URLSearchParams {
  writeChoice(params, `${prefix}${CHUNKER}`, config.chunker);
  writeChoice(params, `${prefix}${RETRIEVER}`, config.retriever);
  writeChoice(params, `${prefix}${RERANKER}`, config.reranker);
  writeChoice(params, `${prefix}${GENERATOR}`, config.generator);
  for (const spec of PIPELINE_PARAMS) {
    params.set(`${prefix}${spec.key}`, formatValue(config[spec.key as 'k' | 'minScore' | 'minCoverage']));
  }
  return params;
}

function readChoice<T extends { readonly id: string; readonly params: readonly ParamSpec[] }>(
  params: URLSearchParams,
  key: string,
  registry: Registry<T>,
  base: ComponentChoice,
): { id: string; params: Record<string, unknown> } {
  const requested = params.get(key);
  const component = (requested !== null ? registry.get(requested) : undefined) ?? registry.require(base.id);
  // Parameters of the base choice carry over only while the component stays the same.
  const values: Record<string, unknown> = component.id === base.id ? { ...base.params } : {};
  for (const spec of component.params) {
    const raw = params.get(`${key}.${spec.key}`);
    if (raw === null) continue;
    const value = parseValue(spec, raw);
    if (value !== undefined) values[spec.key] = value;
  }
  return { id: component.id, params: values };
}

/** Values missing from the URL come from `base` (by default the registry defaults). */
export function readConfig(
  registries: CoreRegistries,
  params: URLSearchParams,
  prefix = '',
  base: PipelineConfig = resolveConfig(registries),
): PipelineConfig {
  const retriever = readChoice(params, `${prefix}${RETRIEVER}`, registries.retrievers, base.retriever);
  const settings: Record<string, unknown> = {};
  for (const spec of PIPELINE_PARAMS) {
    const raw = params.get(`${prefix}${spec.key}`);
    const value = raw === null ? undefined : parseValue(spec, raw);
    // A threshold carries over from the base only while the retriever (and so the score scale) stays the same.
    const inherited = spec.key !== 'minScore' || retriever.id === base.retriever.id;
    settings[spec.key] = value ?? (inherited ? base[spec.key as 'k' | 'minScore' | 'minCoverage'] : undefined);
  }
  return resolveConfig(registries, {
    chunker: readChoice(params, `${prefix}${CHUNKER}`, registries.chunkers, base.chunker),
    retriever,
    reranker: readChoice(params, `${prefix}${RERANKER}`, registries.rerankers, base.reranker),
    generator: readChoice(params, `${prefix}${GENERATOR}`, registries.generators, base.generator),
    ...settings,
  });
}

/** Stable identity of a configuration (resolveConfig fixes the key order). */
export function configKey(config: PipelineConfig): string {
  return JSON.stringify(config);
}

/** True when both configurations produce exactly the same chunks. */
export function sameChunking(a: PipelineConfig, b: PipelineConfig): boolean {
  return JSON.stringify(a.chunker) === JSON.stringify(b.chunker);
}
