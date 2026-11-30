import { describe, expect, it } from 'vitest';
import { createDefaultRegistries } from '../core/defaults';
import { resolveConfig } from '../core/pipeline/config';
import { EVAL_SET } from '../data/evalSet';
import { configKey, readConfig, sameChunking, writeConfig } from './configCodec';
import { readCompareState, readPipelineState, writeCompareState, writePipelineState } from './labState';

const registries = createDefaultRegistries();
const defaults = resolveConfig(registries);
const structural = resolveConfig(registries, {
  chunker: { id: 'structural', params: { rowsPerChunk: 3, contextPrefix: false } },
  retriever: { id: 'bm25', params: { k1: 1.6, casing: 'naive', stemming: true } },
  k: 7,
  minScore: 2.4,
  minCoverage: 0.65,
});

describe('config codec', () => {
  it('round-trips a configuration through URL parameters', () => {
    for (const config of [defaults, structural]) {
      const params = new URLSearchParams(writeConfig(new URLSearchParams(), config).toString());
      expect(readConfig(registries, params)).toEqual(config);
    }
  });

  it('writes readable keys and every value', () => {
    const text = writeConfig(new URLSearchParams(), structural).toString();
    expect(text).toContain('ch=structural');
    expect(text).toContain('ch.contextPrefix=0');
    expect(text).toContain('rt.casing=naive');
    expect(text).toContain('rt.stemming=1');
    expect(text).toContain('minCoverage=0.65');
  });

  it('keeps several configurations apart with prefixes', () => {
    const params = writeConfig(writeConfig(new URLSearchParams(), defaults, 'a.'), structural, 'b.');
    expect(readConfig(registries, params, 'a.')).toEqual(defaults);
    expect(readConfig(registries, params, 'b.')).toEqual(structural);
  });

  it('repairs a hand-edited or damaged link instead of failing', () => {
    const params = new URLSearchParams('ch=nope&ch.size=abc&rt.k1=99&k=-4&minScore=&minCoverage=x&rt.stemming=maybe');
    const config = readConfig(registries, params);
    expect(config.chunker).toEqual(defaults.chunker);
    expect(config.retriever.params.k1).toBe(3); // clamped to the spec maximum
    expect(config.retriever.params.stemming).toBe(false);
    expect(config.k).toBe(1);
    expect(config.minScore).toBe(defaults.minScore);
    expect(config.minCoverage).toBe(defaults.minCoverage);
  });

  it('fills missing values from the base configuration, but drops its parameters when the component changes', () => {
    expect(readConfig(registries, new URLSearchParams('k=9'), '', structural)).toEqual({ ...structural, k: 9 });
    const switched = readConfig(registries, new URLSearchParams('ch=fixed-size'), '', structural);
    expect(switched.chunker).toEqual(defaults.chunker);
    expect(switched.retriever).toEqual(structural.retriever);
  });

  it('round-trips the reranker, the generator and a retriever-specific threshold', () => {
    const full = resolveConfig(registries, {
      retriever: { id: 'lsa', params: { dimensions: 16, minSimilarity: 0.3 } },
      reranker: { id: 'proximity', params: { weight: 1.2 } },
      generator: { id: 'extractive', params: { maxSentences: 3, minSupport: 0.25, stemming: false } },
      minScore: 0.42,
    });
    const text = writeConfig(new URLSearchParams(), full).toString();
    expect(text).toContain('rr=proximity');
    expect(text).toContain('rr.weight=1.2');
    expect(text).toContain('gen=extractive');
    expect(text).toContain('gen.minSupport=0.25');
    expect(readConfig(registries, new URLSearchParams(text))).toEqual(full);
  });

  it('does not carry a threshold over to a retriever with another score scale', () => {
    // The base is BM25 with threshold 2.4; a link that only switches to TF-IDF gets TF-IDF's own default.
    expect(readConfig(registries, new URLSearchParams('rt=tfidf'), '', structural).minScore).toBe(0.1);
    expect(readConfig(registries, new URLSearchParams('rt=bm25'), '', structural).minScore).toBe(2.4);
    // Old links without reranker or generator keys get the defaults.
    const old = readConfig(registries, new URLSearchParams('ch=structural&rt=bm25&k=5&minScore=3&minCoverage=0.8'));
    expect(old.reranker.id).toBe('none');
    expect(old.generator.id).toBe('extractive');
  });

  it('identifies configurations and chunkings', () => {
    expect(configKey(readConfig(registries, writeConfig(new URLSearchParams(), structural)))).toBe(configKey(structural));
    expect(sameChunking(defaults, { ...defaults, k: 2, minScore: 0 })).toBe(true);
    expect(sameChunking(defaults, structural)).toBe(false);
  });
});

describe('lab URL state', () => {
  it('round-trips the pipeline lab state', () => {
    const state = { config: structural, query: { kind: 'question', questionId: 'q14' }, stage: 'evaluation' } as const;
    expect(readPipelineState(registries, EVAL_SET, writePipelineState(state))).toEqual(state);
    const free = { config: defaults, query: { kind: 'free', text: 'arı sütü nedir' }, stage: 'retrieval' } as const;
    expect(readPipelineState(registries, EVAL_SET, writePipelineState(free))).toEqual(free);
  });

  it('falls back to the first question and the first stage', () => {
    const state = readPipelineState(registries, EVAL_SET, new URLSearchParams('q=q999&stage=nowhere&query=%20%20'));
    expect(state.query).toEqual({ kind: 'question', questionId: 'q01' });
    expect(state.stage).toBe('loading');
  });

  it('limits the length of a free-text query', () => {
    const state = readPipelineState(registries, EVAL_SET, new URLSearchParams({ query: 'a'.repeat(1000) }));
    expect(state.query.kind === 'free' && state.query.text.length).toBe(300);
  });

  it('round-trips the comparison state and uses the given defaults', () => {
    const state = { a: structural, b: defaults, questionId: 'q22' };
    expect(readCompareState(registries, EVAL_SET, writeCompareState(state), { a: defaults, b: defaults })).toEqual(state);
    const empty = readCompareState(registries, EVAL_SET, new URLSearchParams(), { a: defaults, b: structural });
    expect(empty).toEqual({ a: defaults, b: structural, questionId: 'q01' });
  });
});
