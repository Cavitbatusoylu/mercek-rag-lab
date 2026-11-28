import type { PipelineConfig } from '../core/pipeline/config';
import { chunkGain } from '../core/pipeline/relevance';
import type { ComponentRef, EvaluationReport, QuestionTrace } from '../core/pipeline/trace';
import type { Chunk, DiagnosisCode, EvalQuestion } from '../core/types';
import { sameChunking } from './configCodec';
import { DIAGNOSIS_ORDER } from './copy';

/**
 * Side-by-side comparison of two configurations. Everything here is derived
 * from the two real traces; nothing is estimated.
 *
 * Ranks can be compared chunk by chunk only when both sides chunk the
 * sources identically. With different chunkers the chunks themselves differ
 * (an id such as "bal-arisi:3" names different text), so results are then
 * compared through what they cover: their relevance to the evidence.
 */

export type Side = 'a' | 'b';

export interface ComparedResult {
  readonly rank: number;
  readonly chunk: Chunk;
  readonly score: number;
  /** Relevance grade of the chunk for the question (0 = not relevant). */
  readonly gain: number;
  /**
   * Rank of the same chunk on the other side: a number, null when it is not
   * a candidate there, undefined when the chunkings differ (not comparable).
   */
  readonly otherRank: number | null | undefined;
  /** Whether the other side shows the same chunk to the user. */
  readonly otherPresented: boolean | undefined;
}

export interface SideResult {
  readonly config: PipelineConfig;
  readonly trace: QuestionTrace;
  readonly results: readonly ComparedResult[];
}

export interface MetricDifference {
  readonly evaluator: ComponentRef;
  readonly a: number | null;
  readonly b: number | null;
  /** b − a; null when either side is undefined. */
  readonly delta: number | null;
}

export interface DiagnosisDifference {
  /** null for the question-level outcome of an unanswerable question. */
  readonly evidenceIndex: number | null;
  readonly a: DiagnosisCode | null;
  readonly b: DiagnosisCode | null;
  readonly changed: boolean;
}

export interface QuestionComparison {
  readonly question: EvalQuestion;
  readonly sameChunking: boolean;
  readonly a: SideResult;
  readonly b: SideResult;
  readonly metrics: readonly MetricDifference[];
  readonly diagnoses: readonly DiagnosisDifference[];
}

const difference = (a: number | null, b: number | null) => (a === null || b === null ? null : b - a);

function sideResults(trace: QuestionTrace, other: QuestionTrace, comparable: boolean): ComparedResult[] {
  const otherRanks = new Map(other.retrieval.output.candidates.map((c) => [c.chunk.id, c.rank]));
  const otherShown = new Set(other.ranking.output.presented.map((c) => c.chunk.id));
  return trace.ranking.output.presented.map((candidate) => ({
    rank: candidate.rank,
    chunk: candidate.chunk,
    score: candidate.score,
    gain: chunkGain(candidate.chunk, trace.question, trace.config.minCoverage),
    otherRank: comparable ? (otherRanks.get(candidate.chunk.id) ?? null) : undefined,
    otherPresented: comparable ? otherShown.has(candidate.chunk.id) : undefined,
  }));
}

export function compareQuestion(a: QuestionTrace, b: QuestionTrace): QuestionComparison {
  if (a.question.id !== b.question.id) throw new Error('Both traces must answer the same question');
  const comparable = sameChunking(a.config, b.config);

  const metrics = a.evaluation.output.metrics.map((metric, index): MetricDifference => {
    const other = b.evaluation.output.metrics[index];
    if (!other || other.evaluator.id !== metric.evaluator.id) throw new Error('Both sides must use the same evaluators');
    return { evaluator: metric.evaluator, a: metric.value, b: other.value, delta: difference(metric.value, other.value) };
  });

  const byIndex = (trace: QuestionTrace) =>
    new Map(trace.evaluation.output.diagnoses.map((d) => [d.evidenceIndex, d.code] as const));
  const codesA = byIndex(a);
  const codesB = byIndex(b);
  const indexes = [...new Set([...codesA.keys(), ...codesB.keys()])].sort((x, y) =>
    x === null ? 1 : y === null ? -1 : x - y,
  );
  const diagnoses = indexes.map((evidenceIndex): DiagnosisDifference => {
    const codeA = codesA.get(evidenceIndex) ?? null;
    const codeB = codesB.get(evidenceIndex) ?? null;
    return { evidenceIndex, a: codeA, b: codeB, changed: codeA !== codeB };
  });

  return {
    question: a.question,
    sameChunking: comparable,
    a: { config: a.config, trace: a, results: sideResults(a, b, comparable) },
    b: { config: b.config, trace: b, results: sideResults(b, a, comparable) },
    metrics,
    diagnoses,
  };
}

export interface MetricSummaryDifference extends MetricDifference {
  readonly definedForA: number;
  readonly definedForB: number;
}

export interface ChangedQuestion {
  readonly question: EvalQuestion;
  readonly a: readonly DiagnosisCode[];
  readonly b: readonly DiagnosisCode[];
}

export interface ReportComparison {
  readonly questionCount: number;
  readonly metrics: readonly MetricSummaryDifference[];
  readonly diagnosisCounts: readonly { readonly code: DiagnosisCode; readonly a: number; readonly b: number }[];
  /** Questions whose diagnoses differ between the two configurations. */
  readonly changedQuestions: readonly ChangedQuestion[];
}

export function compareReports(a: EvaluationReport, b: EvaluationReport): ReportComparison {
  const metrics = a.metrics.map((summary, index): MetricSummaryDifference => {
    const other = b.metrics[index];
    if (!other || other.evaluator.id !== summary.evaluator.id) throw new Error('Both reports must use the same evaluators');
    return {
      evaluator: summary.evaluator,
      a: summary.mean,
      b: other.mean,
      delta: difference(summary.mean, other.mean),
      definedForA: summary.definedFor,
      definedForB: other.definedFor,
    };
  });
  const codes = (trace: QuestionTrace) => trace.evaluation.output.diagnoses.map((d) => d.code);
  const changedQuestions: ChangedQuestion[] = [];
  a.questions.forEach((traceA, index) => {
    const traceB = b.questions[index];
    if (!traceB || traceB.question.id !== traceA.question.id) throw new Error('Both reports must cover the same questions');
    const codesA = codes(traceA);
    const codesB = codes(traceB);
    if (codesA.join() !== codesB.join()) changedQuestions.push({ question: traceA.question, a: codesA, b: codesB });
  });
  return {
    questionCount: a.questions.length,
    metrics,
    diagnosisCounts: DIAGNOSIS_ORDER.map((code) => ({ code, a: a.diagnosisCounts[code], b: b.diagnosisCounts[code] })),
    changedQuestions,
  };
}
