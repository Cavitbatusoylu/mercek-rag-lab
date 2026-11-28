import type { EvaluationInput, IndexStats } from '../components';
import type { ParamValues } from '../params';
import type {
  Chunk,
  Diagnosis,
  DiagnosisCode,
  EvalQuestion,
  ImplementationKind,
  LoadedDocument,
  PipelineStageId,
  RetrievalResult,
  ScoredChunk,
  SourceDocument,
} from '../types';
import type { PipelineConfig } from './config';
import type { EvidenceJudgement } from './relevance';

/**
 * The trace records what every stage received and produced, so the lab can
 * show the whole run. Objects are shared by reference (a chunk in the
 * chunking output is the same object as in the retrieval output), never
 * copied. Durations are measured with performance.now() in this browser.
 */

export interface ComponentRef {
  readonly id: string;
  readonly label: string;
  readonly implementation: ImplementationKind;
}

export interface StageTrace<Input, Output> {
  readonly stage: PipelineStageId;
  /** The component that ran this stage; null when the stage is the pipeline's own logic. */
  readonly component: ComponentRef | null;
  readonly params: ParamValues;
  readonly input: Input;
  readonly output: Output;
  readonly durationMs: number;
}

export interface LoadedDocumentSummary {
  readonly document: LoadedDocument;
  readonly loader: ComponentRef;
  readonly lines: number;
  readonly sections: number;
  readonly rows: number;
}

/** Stages that depend only on the configuration, run once per corpus. */
export interface CorpusTrace {
  readonly loading: StageTrace<{ readonly sources: readonly SourceDocument[] }, { readonly documents: readonly LoadedDocumentSummary[] }>;
  readonly chunking: StageTrace<
    { readonly documents: readonly LoadedDocument[] },
    { readonly chunks: readonly Chunk[]; readonly chunksPerSource: Readonly<Record<string, number>> }
  >;
  /** Building the retriever's index; part of the retrieval stage. */
  readonly indexing: StageTrace<
    { readonly chunks: readonly Chunk[] },
    { readonly indexedChunks: number; readonly stats: IndexStats | null }
  >;
}

export interface RankingOutput {
  /** What the user is shown: the top k candidates, or nothing when the system abstains. */
  readonly presented: readonly ScoredChunk[];
  readonly abstained: boolean;
  readonly topScore: number | null;
}

/** Stages that run for one query. */
export interface QueryTrace {
  readonly config: PipelineConfig;
  readonly corpus: CorpusTrace;
  readonly query: string;
  readonly retrieval: StageTrace<{ readonly query: string }, RetrievalResult>;
  readonly ranking: StageTrace<
    { readonly candidates: readonly ScoredChunk[]; readonly k: number; readonly minScore: number },
    RankingOutput
  >;
}

export interface MetricResult {
  readonly evaluator: ComponentRef;
  readonly params: ParamValues;
  /** null = undefined for this question ("tanımsız"), e.g. no relevant item exists. */
  readonly value: number | null;
}

export interface QuestionTrace extends QueryTrace {
  readonly question: EvalQuestion;
  readonly evaluation: StageTrace<
    { readonly judgements: readonly EvidenceJudgement[]; readonly relevance: EvaluationInput; readonly minCoverage: number },
    { readonly metrics: readonly MetricResult[]; readonly diagnoses: readonly Diagnosis[] }
  >;
}

export interface MetricSummary {
  readonly evaluator: ComponentRef;
  readonly params: ParamValues;
  /** Mean over the questions where the metric is defined; null if it is defined for none. */
  readonly mean: number | null;
  readonly definedFor: number;
}

export interface EvaluationReport {
  readonly config: PipelineConfig;
  readonly corpus: CorpusTrace;
  readonly questions: readonly QuestionTrace[];
  /** One entry per metric; metrics are never combined into a single score. */
  readonly metrics: readonly MetricSummary[];
  readonly diagnosisCounts: Readonly<Record<DiagnosisCode, number>>;
}
