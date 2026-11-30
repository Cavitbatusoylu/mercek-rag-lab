import { describe, expect, it } from 'vitest';
import { resolveConfig } from '../core/pipeline/config';
import { EVAL_SET } from '../data/evalSet';
import {
  LAB_STAGES,
  MAX_QUERY_LENGTH,
  readCompareState,
  readPipelineState,
  writeCompareState,
  writePipelineState,
  type PipelineLabState,
} from './labState';
import { DEFAULT_CONFIG, REGISTRIES, STRUCTURAL_CONFIG } from './runs';

const first = EVAL_SET[0]!.id;
const second = EVAL_SET[1]!.id;
const read = (query: string) => readPipelineState(REGISTRIES, EVAL_SET, new URLSearchParams(query));

describe('pipeline lab state in the URL', () => {
  it('falls back to the first question, the first stage and the default config', () => {
    expect(read('')).toEqual({ config: DEFAULT_CONFIG, query: { kind: 'question', questionId: first }, stage: 'loading' });
  });

  it('round-trips every stage, a question and a free-text query', () => {
    const config = resolveConfig(REGISTRIES, { chunker: { id: 'structural' }, k: 3, minScore: 1.5 });
    for (const stage of LAB_STAGES) {
      const states: PipelineLabState[] = [
        { config, stage, query: { kind: 'question', questionId: second } },
        { config, stage, query: { kind: 'free', text: 'kovanda kaç arı var?' } },
      ];
      for (const state of states) {
        expect(readPipelineState(REGISTRIES, EVAL_SET, writePipelineState(state))).toEqual(state);
      }
    }
  });

  it('repairs unknown questions and stages', () => {
    const state = read('q=does-not-exist&stage=nowhere');
    expect(state.query).toEqual({ kind: 'question', questionId: first });
    expect(state.stage).toBe('loading');
  });

  it('prefers a question id over free text when a link carries both', () => {
    expect(read(`q=${second}&query=bal`).query).toEqual({ kind: 'question', questionId: second });
  });

  it('trims free text, caps its length and ignores blank text', () => {
    const long = 'a'.repeat(MAX_QUERY_LENGTH + 50);
    const state = read(`query=${encodeURIComponent(`  ${long}  `)}`);
    expect(state.query).toEqual({ kind: 'free', text: 'a'.repeat(MAX_QUERY_LENGTH) });
    expect(read('query=%20%20').query).toEqual({ kind: 'question', questionId: first });
  });

  it('refuses an empty evaluation set instead of inventing a question', () => {
    expect(() => readPipelineState(REGISTRIES, [], new URLSearchParams())).toThrow(/empty/);
  });
});

describe('compare lab state in the URL', () => {
  const defaults = { a: DEFAULT_CONFIG, b: STRUCTURAL_CONFIG };

  it('uses the given defaults for each side when the URL is empty', () => {
    expect(readCompareState(REGISTRIES, EVAL_SET, new URLSearchParams(), defaults)).toEqual({
      a: DEFAULT_CONFIG,
      b: STRUCTURAL_CONFIG,
      questionId: first,
    });
  });

  it('round-trips two independent configurations', () => {
    const state = {
      a: resolveConfig(REGISTRIES, { k: 2 }),
      b: resolveConfig(REGISTRIES, { chunker: { id: 'structural' }, k: 7, minCoverage: 0.5 }),
      questionId: second,
    };
    expect(readCompareState(REGISTRIES, EVAL_SET, writeCompareState(state), defaults)).toEqual(state);
  });

  it('keeps the sides apart: a change under one prefix does not leak into the other', () => {
    const params = writeCompareState({ a: DEFAULT_CONFIG, b: DEFAULT_CONFIG, questionId: first });
    params.set('b.k', '9');
    const state = readCompareState(REGISTRIES, EVAL_SET, params, defaults);
    expect(state.a.k).toBe(DEFAULT_CONFIG.k);
    expect(state.b.k).toBe(resolveConfig(REGISTRIES, { k: 9 }).k);
  });
});
