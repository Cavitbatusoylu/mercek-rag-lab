import { describe, expect, it } from 'vitest';
import { PIPELINE_PARAMS, resolveConfig } from '../core/pipeline/config';
import type { ParamSpec } from '../core/params';
import { describeConfig, formatParamValue, summarizeConfig } from './describe';
import { REGISTRIES } from './runs';

const spec = (key: string): ParamSpec => {
  const found = PIPELINE_PARAMS.find((candidate) => candidate.key === key);
  if (!found) throw new Error(`No pipeline param ${key}`);
  return found;
};

describe('configuration descriptions', () => {
  it('formats booleans, numbers and percentages in Turkish', () => {
    const boolean: ParamSpec = { kind: 'boolean', key: 'x', label: 'X', description: '', default: false };
    expect(formatParamValue(boolean, true)).toBe('açık');
    expect(formatParamValue(boolean, false)).toBe('kapalı');
    expect(formatParamValue(spec('minScore'), 1.25)).toBe('1,25');
    expect(formatParamValue(spec('minCoverage'), 0.8)).toBe('%80');
  });

  it('shows the label of a select option, and the raw value if the option is unknown', () => {
    const select: ParamSpec = {
      kind: 'select',
      key: 'mode',
      label: 'Mod',
      description: '',
      default: 'a',
      options: [{ value: 'a', label: 'Birinci' }],
    };
    expect(formatParamValue(select, 'a')).toBe('Birinci');
    expect(formatParamValue(select, 'zz')).toBe('zz');
  });

  it('describes every component and setting with the registry’s own labels', () => {
    const config = resolveConfig(REGISTRIES, { chunker: { id: 'structural' }, k: 4 });
    const description = describeConfig(REGISTRIES, config);
    const chunker = REGISTRIES.chunkers.require('structural');
    expect(description.chunker.label).toBe(chunker.label);
    expect(description.chunker.implementation).toBe(chunker.implementation);
    expect(description.chunker.params.map((p) => p.key)).toEqual(chunker.params.map((p) => p.key));
    expect(description.retriever.id).toBe(config.retriever.id);
    expect(description.settings.map((s) => s.key)).toEqual(PIPELINE_PARAMS.map((p) => p.key));
    expect(description.settings.find((s) => s.key === 'k')?.value).toBe('4');
  });

  it('summarises a configuration on one line', () => {
    const config = resolveConfig(REGISTRIES, { chunker: { id: 'structural' }, k: 5 });
    const chunker = REGISTRIES.chunkers.require('structural').label;
    const retriever = REGISTRIES.retrievers.require(config.retriever.id).label;
    expect(summarizeConfig(REGISTRIES, config)).toBe(`${chunker} + ${retriever}, k = 5`);
    const reranked = resolveConfig(REGISTRIES, { chunker: { id: 'structural' }, retriever: { id: 'hybrid' }, reranker: { id: 'proximity' } });
    expect(summarizeConfig(REGISTRIES, reranked)).toBe(`${chunker} + Hibrit (BM25 + LSA, RRF) + Terim yakınlığı, k = 5`);
  });

  it('describes the reranker and the generator', () => {
    const description = describeConfig(REGISTRIES, resolveConfig(REGISTRIES, { reranker: { id: 'proximity' } }));
    expect(description.reranker).toMatchObject({ id: 'proximity', implementation: 'simulation' });
    expect(description.reranker.params.map((p) => p.key)).toEqual(['weight']);
    expect(description.generator.params.map((p) => p.key)).toEqual(['maxSentences', 'minSupport', 'stemming']);
  });
});
