/**
 * Pipeline component contracts.
 *
 * Every component is a plain object registered in a Registry (see
 * registry.ts). Adding a component means writing a new object that
 * satisfies one of these interfaces and registering it; no existing
 * component, pipeline or UI code has to change.
 *
 * All components carry the same descriptive fields (ComponentInfo), so the
 * UI can list them, show their "Simülasyon" / "Gerçek algoritma" label and
 * build their settings from `params`.
 */

import type { ParamSpec, ParamValues } from './params';
import type { AnalyzerOptions } from './text/analyze';
import type {
  CharRange,
  Chunk,
  Diagnosis,
  EvalQuestion,
  ImplementationKind,
  LoadedDocument,
  RetrievalResult,
  ScoredChunk,
  SourceDocument,
  SourceType,
  Token,
} from './types';

export interface ComponentInfo {
  /** Stable identifier; also used in shareable links. */
  readonly id: string;
  /** Turkish display name. */
  readonly label: string;
  /** Turkish one-paragraph explanation of what the component does. */
  readonly description: string;
  readonly implementation: ImplementationKind;
  readonly params: readonly ParamSpec[];
}

/** Turns a source into a document with line, section and row structure. */
export interface Loader extends ComponentInfo {
  readonly sourceType: SourceType;
  load(source: SourceDocument): LoadedDocument;
}

/**
 * Splits a document into chunks. Must be pure and deterministic, and every
 * chunk must satisfy the ChunkMetadata.range invariant.
 */
export interface Chunker extends ComponentInfo {
  chunk(document: LoadedDocument, params: ParamValues): Chunk[];
}

/**
 * Tokenizers may need to learn from a corpus first (e.g. BPE), so a
 * registered Tokenizer produces a ready-to-use model.
 */
export interface Tokenizer extends ComponentInfo {
  prepare(corpus: readonly string[], params: ParamValues): TokenizerModel;
}

export interface TokenizerModel {
  tokenize(text: string): Token[];
  /** Number of entries in the learned vocabulary, when the tokenizer has one. */
  readonly vocabularySize?: number;
}

/**
 * Builds a searchable index over a fixed set of chunks. A lexical retriever
 * analyses text into terms itself; analysis choices such as Turkish
 * normalisation or stemming are exposed as its `params`.
 */
export interface Retriever extends ComponentInfo {
  index(chunks: readonly Chunk[], params: ParamValues): RetrieverIndex;
  /**
   * Range of this retriever's scores, for the "yeterli bilgi yok" threshold.
   * Omitted for open-ended scores (BM25), which use the pipeline default.
   */
  readonly scoreScale?: ScoreScale;
}

export interface ScoreScale {
  /** Largest meaningful threshold (e.g. 1 for a cosine similarity). */
  readonly max: number;
  readonly step: number;
  readonly defaultMinScore: number;
}

export interface RetrieverIndex {
  /** Returns the full candidate list; see the RetrievalResult contract. */
  search(query: string): RetrievalResult;
  /** Facts about the built index, for retrievers that can report them. */
  readonly stats?: IndexStats;
}

export interface IndexStats {
  readonly documents: number;
  /** Mean number of terms per indexed chunk. */
  readonly averageTerms: number;
  /** Number of distinct terms after analysis. */
  readonly vocabularySize: number;
}

export interface RerankInput {
  readonly result: RetrievalResult;
  /** The analysis the retriever applied, so the reranker reads terms the same way. */
  readonly analyzer: AnalyzerOptions;
}

/**
 * Re-scores and re-orders retrieved candidates. The output keeps the
 * RetrievalResult contract (sorted by score, ranks 1..n) and records each
 * candidate's original score and rank in `rerank`.
 */
export interface Reranker extends ComponentInfo {
  rerank(input: RerankInput, params: ParamValues): RetrievalResult;
}

export interface GeneratorInput {
  readonly query: string;
  /** The chunks the ranking stage presented, in rank order; empty when it abstained. */
  readonly presented: readonly ScoredChunk[];
  readonly analyzer: AnalyzerOptions;
}

/** One sentence of a generated answer and where it came from. */
export interface AnswerSentence {
  readonly text: string;
  /** 1-based number of the presented chunk it cites. */
  readonly citation: number;
  readonly chunkId: string;
  readonly sourceId: string;
  readonly sourceTitle: string;
  /** Span of the source text the sentence was taken from. */
  readonly range: CharRange;
  readonly score: number;
  readonly matchedTerms: readonly string[];
}

export interface GeneratedAnswer {
  /** True when the generator said "yeterli bilgi yok". */
  readonly abstained: boolean;
  /** Why it abstained; null when it answered. */
  readonly reason: 'no-context' | 'no-support' | null;
  /** The answer as shown, with citation marks such as "[1]". */
  readonly text: string;
  readonly sentences: readonly AnswerSentence[];
  /** How many sentences of the presented chunks were scored. */
  readonly consideredSentences: number;
}

/** Writes an answer from the presented chunks (the "G" of RAG). */
export interface Generator extends ComponentInfo {
  generate(input: GeneratorInput, params: ParamValues): GeneratedAnswer;
}

/**
 * Relevance-judged ranking handed to metrics. Metrics never see chunks,
 * only grades, so they can be unit-tested with hand-computed examples.
 *
 * The unit of relevance is the chunk (standard IR practice): a chunk is
 * relevant to a question when it sufficiently covers one of the question's
 * evidence spans; the judging rule is part of the pipeline, not of metrics.
 * Consequently the number of relevant items depends on the chunking. Whether
 * each evidence span was found is reported separately by diagnosis.
 */
export interface EvaluationInput {
  /** Grade of the retrieved chunk at each rank (index 0 is rank 1); 0 means not relevant. */
  readonly gains: readonly number[];
  /**
   * Grades of every relevant chunk in the corpus, retrieved or not (Recall
   * denominator, ideal DCG). The positive grades in `gains` must be a
   * sub-multiset of these; metrics reject input that breaks this.
   */
  readonly relevantGains: readonly number[];
}

/** A ranking metric such as Recall@k, MRR or nDCG@k. */
export interface Evaluator extends ComponentInfo {
  /**
   * Returns null when the metric is undefined for the input (for example a
   * question with no relevant items). Null is shown as "tanımsız", never as 0.
   */
  evaluate(input: EvaluationInput, params: ParamValues): number | null;
}

export interface DiagnosisInput {
  readonly question: EvalQuestion;
  /** Every chunk produced for the corpus by the chunking stage. */
  readonly chunks: readonly Chunk[];
  readonly retrieval: RetrievalResult;
  /** Size of the result list shown to the user. */
  readonly k: number;
  /** True when the system responded "yeterli bilgi yok" instead of presenting chunks. */
  readonly abstained: boolean;
  /** Score below which the system abstains (reported in explanations). */
  readonly minScore: number;
  /** Share of an evidence span a chunk must contain to count as covering it (0–1). */
  readonly minCoverage: number;
}

/** A rule-based check (no language model) that explains a retrieval outcome. */
export interface DiagnosisRule extends ComponentInfo {
  /** Returns an empty array when the rule does not apply. */
  diagnose(input: DiagnosisInput, params: ParamValues): Diagnosis[];
}
