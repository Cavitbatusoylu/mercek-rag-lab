import { describe, expect, it } from 'vitest';
import { EVAL_SET } from '../../data/evalSet';
import { SOURCES } from '../../data/sources';
import type { GeneratedAnswer } from '../components';
import { createDefaultRegistries } from '../defaults';
import { testQuestion } from '../testing/fixtures';
import { minScoreSpec, resolveConfig } from './config';
import { analyzerOptions, checkAnswer, evaluateAll, prepareCorpus, runQuery, runQuestion } from './pipeline';
import { ANSWER_VERDICTS } from './trace';

const registries = createDefaultRegistries();

function answer(sentences: [string, number, number][], abstained = false): GeneratedAnswer {
  return {
    abstained,
    reason: abstained ? 'no-support' : null,
    text: abstained ? 'Yeterli bilgi yok.' : 'cevap',
    consideredSentences: sentences.length,
    sentences: sentences.map(([sourceId, start, end], i) => ({
      text: 'cümle',
      citation: i + 1,
      chunkId: `c${i}`,
      sourceId,
      sourceTitle: 'Kaynak',
      range: { start, end },
      score: 1,
      matchedTerms: [],
    })),
  };
}

describe('configuration', () => {
  it('defaults to no reranker and the extractive generator', () => {
    const config = resolveConfig(registries);
    expect(config.reranker).toEqual({ id: 'none', params: {} });
    expect(config.generator.id).toBe('extractive');
    expect(config.generator.params).toEqual({ maxSentences: 2, minSupport: 0.4, stemming: true });
  });

  it('takes the threshold default and range from the chosen retriever', () => {
    expect(resolveConfig(registries).minScore).toBe(3);
    expect(resolveConfig(registries, { retriever: { id: 'tfidf' } }).minScore).toBe(0.1);
    expect(resolveConfig(registries, { retriever: { id: 'lsa' } }).minScore).toBe(0.5);
    // A BM25-sized threshold is clamped to a cosine retriever's 0–1 scale, and snapped to its step.
    expect(resolveConfig(registries, { retriever: { id: 'tfidf' }, minScore: 3 }).minScore).toBe(1);
    expect(resolveConfig(registries, { retriever: { id: 'hybrid' }, minScore: 0.333 }).minScore).toBe(0.33);
    expect(minScoreSpec(undefined).max).toBe(20);
    expect(minScoreSpec({ max: 1, step: 0.01, defaultMinScore: 0.2 })).toMatchObject({ max: 1, step: 0.01, default: 0.2 });
  });

  it('falls back to the defaults for unknown reranker and generator ids', () => {
    const config = resolveConfig(registries, { reranker: { id: 'nope' }, generator: { id: 'llm' } });
    expect(config.reranker.id).toBe('none');
    expect(config.generator.id).toBe('extractive');
  });

  it('reads the analysis options from the retriever, whatever the retriever', () => {
    const config = resolveConfig(registries, { retriever: { id: 'lsa', params: { stemming: true, casing: 'naive' } } });
    expect(analyzerOptions(config)).toEqual({ casing: 'naive', foldDiacritics: false, stemming: true });
  });
});

describe('pipeline stages', () => {
  const question = EVAL_SET.find((q) => q.id === 'q02')!;

  it('records reranking and generation for every query', () => {
    const corpus = prepareCorpus(registries, SOURCES, resolveConfig(registries, { chunker: { id: 'structural' } }));
    const trace = runQuery(corpus, question.question);
    // With "none" the reranking output is the retrieval output itself.
    expect(trace.reranking.output).toBe(trace.retrieval.output);
    expect(trace.reranking.component?.id).toBe('none');
    expect(trace.ranking.input.candidates).toBe(trace.reranking.output.candidates);
    expect(trace.generation.stage).toBe('generation');
    expect(trace.generation.component).toMatchObject({ id: 'extractive', implementation: 'simulation' });
    expect(trace.generation.input.presented).toBe(trace.ranking.output.presented);
    expect(trace.generation.output.abstained).toBe(false);
    expect(trace.generation.output.sentences[0]!.citation).toBe(1);
  });

  it('ranks, evaluates and diagnoses the reranked list', () => {
    const config = resolveConfig(registries, { chunker: { id: 'structural' }, reranker: { id: 'proximity', params: { weight: 2 } } });
    const trace = runQuestion(prepareCorpus(registries, SOURCES, config), question);
    expect(trace.reranking.component?.id).toBe('proximity');
    expect(trace.ranking.input.candidates).toBe(trace.reranking.output.candidates);
    for (const candidate of trace.reranking.output.candidates) expect(candidate.rerank).toBeDefined();
    expect(trace.ranking.output.topScore).toBe(trace.reranking.output.candidates[0]!.score);
  });

  it('answers from source sentences only, each inside its cited chunk', () => {
    const corpus = prepareCorpus(registries, SOURCES, resolveConfig(registries, { chunker: { id: 'structural' } }));
    for (const q of EVAL_SET) {
      const trace = runQuery(corpus, q.question);
      const { presented } = trace.ranking.output;
      for (const sentence of trace.generation.output.sentences) {
        const chunk = presented[sentence.citation - 1]!.chunk;
        expect(chunk.id).toBe(sentence.chunkId);
        expect(sentence.range.start).toBeGreaterThanOrEqual(chunk.metadata.range.start);
        expect(sentence.range.end).toBeLessThanOrEqual(chunk.metadata.range.end);
      }
      if (trace.ranking.output.abstained) expect(trace.generation.output.reason).toBe('no-context');
    }
  });

  it('counts one answer verdict per question in the report', () => {
    const report = evaluateAll(prepareCorpus(registries, SOURCES, resolveConfig(registries)), EVAL_SET);
    const total = ANSWER_VERDICTS.reduce((sum, verdict) => sum + report.answerCounts[verdict], 0);
    expect(total).toBe(EVAL_SET.length);
    for (const trace of report.questions) {
      const { verdict } = trace.evaluation.output.answer;
      expect(trace.question.answerable ? ['grounded', 'partial', 'off-evidence', 'wrong-abstention'] : ['correct-abstention', 'false-answer']).toContain(verdict);
    }
  });
});

describe('answer check', () => {
  const two = testQuestion([
    [10, 20],
    [50, 60],
  ]);

  it('grades how much of the evidence the answer quotes', () => {
    expect(checkAnswer(two, answer([['s', 5, 25], ['s', 55, 70]]))).toEqual({ verdict: 'grounded', evidenceInAnswer: [true, true], sentencesOffEvidence: 0 });
    expect(checkAnswer(two, answer([['s', 5, 25], ['s', 80, 90]]))).toEqual({ verdict: 'partial', evidenceInAnswer: [true, false], sentencesOffEvidence: 1 });
    expect(checkAnswer(two, answer([['s', 20, 50]])).verdict).toBe('off-evidence'); // touches both, overlaps neither
    expect(checkAnswer(two, answer([['other', 10, 20]])).verdict).toBe('off-evidence');
    expect(checkAnswer(two, answer([], true)).verdict).toBe('wrong-abstention');
  });

  it('expects "yeterli bilgi yok" for an unanswerable question', () => {
    const unanswerable = testQuestion([]);
    expect(checkAnswer(unanswerable, answer([], true))).toEqual({ verdict: 'correct-abstention', evidenceInAnswer: [], sentencesOffEvidence: 0 });
    expect(checkAnswer(unanswerable, answer([['s', 0, 5]])).verdict).toBe('false-answer');
  });
});
