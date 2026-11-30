import { PIPELINE_PARAMS, type ComponentChoice, type PipelineConfig } from '../core/pipeline/config';
import type { ParamSpec, ParamValue } from '../core/params';
import type { CoreRegistries } from '../core/registry';
import type { ImplementationKind } from '../core/types';
import { formatDecimal } from './format';

/** Human-readable descriptions of a configuration, built from the registry's own labels. */

export interface ParamDescription {
  readonly key: string;
  readonly label: string;
  readonly value: string;
}

export interface ChoiceDescription {
  readonly id: string;
  readonly label: string;
  readonly implementation: ImplementationKind;
  readonly params: readonly ParamDescription[];
}

export function formatParamValue(spec: ParamSpec, value: ParamValue): string {
  switch (spec.kind) {
    case 'boolean':
      return value === true ? 'açık' : 'kapalı';
    case 'select':
      return spec.options.find((option) => option.value === value)?.label ?? String(value);
    case 'number':
      if (spec.key === 'minCoverage' && typeof value === 'number') return `%${formatDecimal(value * 100)}`;
      return typeof value === 'number' ? formatDecimal(value) : String(value);
  }
}

function describeParams(specs: readonly ParamSpec[], values: Readonly<Record<string, ParamValue>>): ParamDescription[] {
  return specs.flatMap((spec) => {
    const value = values[spec.key];
    return value === undefined ? [] : [{ key: spec.key, label: spec.label, value: formatParamValue(spec, value) }];
  });
}

function describeChoice<T extends { id: string; label: string; implementation: ImplementationKind; params: readonly ParamSpec[] }>(
  component: T,
  choice: ComponentChoice,
): ChoiceDescription {
  return {
    id: component.id,
    label: component.label,
    implementation: component.implementation,
    params: describeParams(component.params, choice.params),
  };
}

export interface ConfigDescription {
  readonly chunker: ChoiceDescription;
  readonly retriever: ChoiceDescription;
  readonly reranker: ChoiceDescription;
  readonly generator: ChoiceDescription;
  readonly settings: readonly ParamDescription[];
}

export function describeConfig(registries: CoreRegistries, config: PipelineConfig): ConfigDescription {
  return {
    chunker: describeChoice(registries.chunkers.require(config.chunker.id), config.chunker),
    retriever: describeChoice(registries.retrievers.require(config.retriever.id), config.retriever),
    reranker: describeChoice(registries.rerankers.require(config.reranker.id), config.reranker),
    generator: describeChoice(registries.generators.require(config.generator.id), config.generator),
    settings: describeParams(PIPELINE_PARAMS, { k: config.k, minScore: config.minScore, minCoverage: config.minCoverage }),
  };
}

/** One line, e.g. "Yapısal (başlık tabanlı) + BM25, k = 5" (a reranker is named when one is used). */
export function summarizeConfig(registries: CoreRegistries, config: PipelineConfig): string {
  const chunker = registries.chunkers.require(config.chunker.id).label;
  const retriever = registries.retrievers.require(config.retriever.id).label;
  const reranker = config.reranker.id === 'none' ? '' : ` + ${registries.rerankers.require(config.reranker.id).label}`;
  return `${chunker} + ${retriever}${reranker}, k = ${config.k}`;
}
