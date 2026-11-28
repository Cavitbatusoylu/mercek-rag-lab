import { createDefaultRegistries } from '../core/defaults';
import { resolveConfig, type PipelineConfig } from '../core/pipeline/config';
import { evaluateAll, prepareCorpus, runQuery, runQuestion, type PreparedCorpus } from '../core/pipeline/pipeline';
import type { EvaluationReport, QueryTrace, QuestionTrace } from '../core/pipeline/trace';
import { EVAL_SET } from '../data/evalSet';
import { SOURCES } from '../data/sources';
import { configKey } from './configCodec';

/** The lab's single set of registered components. */
export const REGISTRIES = createDefaultRegistries();

export const DEFAULT_CONFIG: PipelineConfig = resolveConfig(REGISTRIES);

/** Starting point for comparisons: the same settings, chunked by document structure. */
export const STRUCTURAL_CONFIG: PipelineConfig = resolveConfig(REGISTRIES, { chunker: { id: 'structural' } });

/**
 * Small least-recently-used cache. Preparing a corpus or evaluating the
 * whole question set is fast but not free, and the same configuration is
 * asked for by several components on every render.
 */
class LruCache<V> {
  private readonly entries = new Map<string, V>();
  constructor(private readonly capacity: number) {}

  getOrCreate(key: string, create: () => V): V {
    const existing = this.entries.get(key);
    if (existing !== undefined) {
      this.entries.delete(key);
      this.entries.set(key, existing);
      return existing;
    }
    const value = create();
    this.entries.set(key, value);
    if (this.entries.size > this.capacity) {
      const oldest = this.entries.keys().next().value;
      if (oldest !== undefined) this.entries.delete(oldest);
    }
    return value;
  }
}

const corpora = new LruCache<PreparedCorpus>(8);
// Large enough for the eight analysis variants of the Türkçe katmanı page plus a comparison.
const reports = new LruCache<EvaluationReport>(12);
const questionRuns = new LruCache<QuestionTrace>(16);
const queryRuns = new LruCache<QueryTrace>(16);

/**
 * Durations in the trace are measured when the corpus is first prepared for
 * a configuration; later requests return that same measured run.
 */
export function getCorpus(config: PipelineConfig): PreparedCorpus {
  return corpora.getOrCreate(configKey(config), () => prepareCorpus(REGISTRIES, SOURCES, config));
}

export function getReport(config: PipelineConfig): EvaluationReport {
  return reports.getOrCreate(configKey(config), () => evaluateAll(getCorpus(config), EVAL_SET));
}

export function getQuestionTrace(config: PipelineConfig, questionId: string): QuestionTrace {
  const question = getQuestion(questionId);
  if (!question) throw new Error(`Unknown question ${questionId}`);
  return questionRuns.getOrCreate(`${questionId}|${configKey(config)}`, () => runQuestion(getCorpus(config), question));
}

export function getQueryTrace(config: PipelineConfig, text: string): QueryTrace {
  return queryRuns.getOrCreate(`${JSON.stringify(text)}|${configKey(config)}`, () => runQuery(getCorpus(config), text));
}

export function getQuestion(id: string | null) {
  return id === null ? undefined : EVAL_SET.find((question) => question.id === id);
}
