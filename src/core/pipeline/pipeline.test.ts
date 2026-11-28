import { describe, expect, it } from 'vitest';
import { EVAL_SET } from '../../data/evalSet';
import { SOURCES } from '../../data/sources';
import { createDefaultRegistries } from '../defaults';
import { meanOfDefined } from '../evaluators/metrics';
import type { EvalQuestion } from '../types';
import { PIPELINE_PARAMS, resolveConfig } from './config';
import { evaluateAll, prepareCorpus, runQuery, runQuestion } from './pipeline';

const registries = createDefaultRegistries();
const q = (id: string): EvalQuestion => EVAL_SET.find((question) => question.id === id)!;
const prepare = (config: unknown) => prepareCorpus(registries, SOURCES, resolveConfig(registries, config));
const STRUCTURAL = { chunker: { id: 'structural' } };

describe('resolveConfig', () => {
  it('fills a complete default configuration from nothing', () => {
    const config = resolveConfig(registries);
    expect(config.chunker.id).toBe('fixed-size'); // first registered
    expect(config.retriever.id).toBe('bm25');
    expect(config.chunker.params).toMatchObject({ size: 300, overlap: 60, snapToWords: true });
    expect(config).toMatchObject({ k: 5, minScore: 3, minCoverage: 0.8 });
  });

  it('repairs garbage instead of failing', () => {
    const config = resolveConfig(registries, {
      chunker: { id: 'no-such-chunker', params: { size: 'big' } },
      retriever: 'bm25',
      k: 99,
      minCoverage: 0.1,
    });
    expect(config.chunker).toEqual(resolveConfig(registries).chunker);
    expect(config.k).toBe(20);
    expect(config.minCoverage).toBe(0.5);
    expect(resolveConfig(registries, null)).toEqual(resolveConfig(registries));
  });

  it('keeps valid choices and parameters', () => {
    const config = resolveConfig(registries, { chunker: { id: 'structural', params: { rowsPerChunk: 2 } }, k: 3 });
    expect(config.chunker).toEqual({ id: 'structural', params: { maxChars: 1200, rowsPerChunk: 2, contextPrefix: true } });
    expect(config.k).toBe(3);
  });

  it('exposes the pipeline settings as parameter specs', () => {
    expect(PIPELINE_PARAMS.map((spec) => spec.key)).toEqual(['k', 'minScore', 'minCoverage']);
  });
});

describe('corpus trace', () => {
  const corpus = prepare(STRUCTURAL);
  const { loading, chunking, indexing } = corpus.trace;

  it('records each corpus stage with its component and parameters', () => {
    expect([loading.stage, chunking.stage, indexing.stage]).toEqual(['loading', 'chunking', 'retrieval']);
    expect(loading.output.documents.map((d) => d.loader.id)).toEqual(['text', 'markdown', 'csv']);
    expect(chunking.component).toEqual({ id: 'structural', label: 'Yapısal (başlık tabanlı)', implementation: 'real' });
    expect(chunking.params).toEqual(corpus.config.chunker.params);
    expect(indexing.component?.id).toBe('bm25');
    for (const stage of [loading, chunking, indexing]) expect(stage.durationMs).toBeGreaterThanOrEqual(0);
  });

  it('counts are consistent between stages', () => {
    const counts = Object.values(chunking.output.chunksPerSource).reduce((a, b) => a + b, 0);
    expect(counts).toBe(chunking.output.chunks.length);
    expect(indexing.output.indexedChunks).toBe(chunking.output.chunks.length);
    expect(indexing.output.stats?.documents).toBe(chunking.output.chunks.length);
    expect(indexing.output.stats?.vocabularySize).toBeGreaterThan(100);
    expect(loading.output.documents.find((d) => d.document.source.type === 'csv')?.rows).toBe(20);
  });
});

describe('query trace', () => {
  it('shares chunk objects between stages instead of copying them', () => {
    const corpus = prepare(STRUCTURAL);
    const trace = runQuery(corpus, 'Yıllık üyelik aidatı ne kadar?');
    const top = trace.retrieval.output.candidates[0]!;
    expect(corpus.trace.chunking.output.chunks).toContain(top.chunk);
    expect(trace.ranking.output.presented[0]).toBe(top);
  });

  it('presents at most k results, or nothing below the threshold', () => {
    const shown = runQuery(prepare({ ...STRUCTURAL, k: 2, minScore: 0 }), 'kovan bal arı');
    expect(shown.ranking.output.presented).toHaveLength(2);
    expect(shown.ranking.output.abstained).toBe(false);
    const silent = runQuery(prepare({ ...STRUCTURAL, minScore: 20 }), 'kovan bal arı');
    expect(silent.ranking.output).toMatchObject({ presented: [], abstained: true });
    expect(silent.ranking.output.topScore).toBeGreaterThan(0);
  });

  it('abstains when nothing matches at all', () => {
    const trace = runQuery(prepare({ ...STRUCTURAL, minScore: 0 }), 'xyzzy');
    expect(trace.ranking.output).toEqual({ presented: [], abstained: true, topScore: null });
  });
});

describe('question traces on the real data', () => {
  const code = (config: unknown, id: string) =>
    runQuestion(prepare(config), q(id)).evaluation.output.diagnoses.map((d) => d.code);

  it('found: q11 (membership fee) is the top result with structural chunking', () => {
    const trace = runQuestion(prepare(STRUCTURAL), q('q11'));
    expect(trace.evaluation.output.diagnoses).toEqual([expect.objectContaining({ code: 'found', facts: expect.objectContaining({ rank: 1 }) })]);
    const values = Object.fromEntries(trace.evaluation.output.metrics.map((m) => [m.evaluator.id, m.value]));
    expect(values).toEqual({ 'recall-at-k': 1, mrr: 1, 'ndcg-at-k': 1 });
  });

  it('not-retrieved → found: q14 needs stemming ("nemi" / "nem", "bala" / "bal")', () => {
    expect(code(STRUCTURAL, 'q14')).toEqual(['not-retrieved']);
    expect(code({ chunker: { id: 'structural' }, retriever: { id: 'bm25', params: { stemming: true } }, minScore: 0 }, 'q14')).toEqual(['found']);
  });

  it('truncated: tiny fixed-size chunks cut q09’s two-sentence evidence', () => {
    expect(code({ chunker: { id: 'fixed-size', params: { size: 60, overlap: 0 } } }, 'q09')).toEqual(['truncated']);
  });

  it('ranked-out and wrongly-abstained come from k and the threshold', () => {
    expect(code({ ...STRUCTURAL, k: 1, minScore: 0 }, 'q22')).toContain('ranked-out');
    expect(code({ ...STRUCTURAL, minScore: 20 }, 'q11')).toEqual(['wrongly-abstained']);
  });

  it('MRR looks past k while Recall@k and nDCG@k do not (q22, k = 1)', () => {
    const trace = runQuestion(prepare({ ...STRUCTURAL, k: 1, minScore: 0 }), q('q22'));
    const ranks = trace.evaluation.output.diagnoses.map((d) => [d.code, d.facts.rank]);
    expect(ranks[0]).toEqual(['ranked-out', 3]);
    const values = Object.fromEntries(trace.evaluation.output.metrics.map((m) => [m.evaluator.id, m.value]));
    expect(values['recall-at-k']).toBe(0);
    expect(values['ndcg-at-k']).toBe(0);
    expect(values.mrr).toBeCloseTo(1 / 3, 12);
  });

  it('unanswerable questions: false-evidence or correctly-abstained depending on the threshold', () => {
    expect(code({ ...STRUCTURAL, minScore: 0 }, 'q30')).toEqual(['false-evidence']);
    expect(code({ ...STRUCTURAL, minScore: 20 }, 'q30')).toEqual(['correctly-abstained']);
    const trace = runQuestion(prepare(STRUCTURAL), q('q30'));
    for (const metric of trace.evaluation.output.metrics) expect(metric.value).toBeNull();
  });
});

describe('abstention threshold (backs the README claim)', () => {
  it.each([
    ['default settings', {}],
    ['structural chunking', STRUCTURAL],
  ])('no threshold separates answerable from unanswerable questions with %s', (_label, config) => {
    const corpus = prepare({ ...(config as object), minScore: 0 });
    const top = (question: EvalQuestion) => runQuery(corpus, question.question).ranking.output.topScore ?? 0;
    const answerable = EVAL_SET.filter((question) => question.answerable).map(top);
    const unanswerable = EVAL_SET.filter((question) => !question.answerable).map(top);
    expect(Math.max(...unanswerable)).toBeGreaterThan(Math.min(...answerable));
  });
});

describe('evaluateAll', () => {
  const report = evaluateAll(prepare(STRUCTURAL), EVAL_SET);

  it('diagnoses every evidence span and every unanswerable question exactly once', () => {
    const spans = EVAL_SET.reduce((sum, question) => sum + question.evidence.length, 0);
    const unanswerable = EVAL_SET.filter((question) => !question.answerable).length;
    const total = Object.values(report.diagnosisCounts).reduce((a, b) => a + b, 0);
    expect(total).toBe(spans + unanswerable);
    for (const trace of report.questions) {
      const expected = trace.question.answerable ? trace.question.evidence.length : 1;
      expect(trace.evaluation.output.diagnoses, trace.question.id).toHaveLength(expected);
    }
  });

  it('reports each metric separately as the mean over questions where it is defined', () => {
    expect(report.metrics.map((m) => m.evaluator.id)).toEqual(['recall-at-k', 'mrr', 'ndcg-at-k']);
    report.metrics.forEach((summary, index) => {
      const values = report.questions.map((trace) => trace.evaluation.output.metrics[index]!.value);
      expect(summary.mean).toBe(meanOfDefined(values));
      expect(summary.definedFor).toBe(25); // every answerable question, never the unanswerable ones
      expect(summary.mean!).toBeGreaterThanOrEqual(0);
      expect(summary.mean!).toBeLessThanOrEqual(1);
    });
  });

  it('metrics and diagnosis agree: Recall@k > 0 exactly when some evidence is "found"', () => {
    for (const trace of report.questions.filter((t) => t.question.answerable)) {
      const recall = trace.evaluation.output.metrics.find((m) => m.evaluator.id === 'recall-at-k')!.value!;
      const found = trace.evaluation.output.diagnoses.some((d) => d.code === 'found');
      expect(recall > 0, trace.question.id).toBe(found);
    }
  });

  it('is deterministic apart from timings', () => {
    const again = evaluateAll(prepare(STRUCTURAL), EVAL_SET);
    expect(again.metrics.map((m) => m.mean)).toEqual(report.metrics.map((m) => m.mean));
    expect(again.diagnosisCounts).toEqual(report.diagnosisCounts);
  });
});
