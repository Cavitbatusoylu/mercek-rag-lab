/**
 * Core data model shared by every pipeline stage.
 *
 * Offsets convention (used everywhere in this file):
 *   - Offsets are JavaScript string indices (UTF-16 code units) into the
 *     canonical text of a source (see src/data/text.ts).
 *   - Ranges are half-open: [start, end).
 * Turkish letters are all in the Basic Multilingual Plane, so for the
 * sample data a code unit is also a character.
 */

/** How a component is implemented; shown as a label on every component. */
export type ImplementationKind = 'simulation' | 'real';

export interface CharRange {
  readonly start: number;
  readonly end: number;
}

// ---------------------------------------------------------------------------
// Sources
// ---------------------------------------------------------------------------

export type SourceType = 'text' | 'markdown' | 'csv';
export type SourceId = string;

export interface SourceDocument {
  readonly id: SourceId;
  readonly title: string;
  readonly type: SourceType;
  readonly fileName: string;
  /** ISO date (YYYY-MM-DD) of the document. */
  readonly date: string;
  readonly tags: readonly string[];
  readonly description: string;
  /** Canonical text. Every CharRange about this source points into it. */
  readonly text: string;
}

/** Structure a Loader extracts; offsets point into `source.text`. */
export interface DocumentStructure {
  /** Offset at which each line starts; line n (1-based) starts at lineStarts[n - 1]. */
  readonly lineStarts: readonly number[];
  /** Markdown heading sections, in document order. Empty for other types. */
  readonly sections: readonly DocumentSection[];
  /** CSV data rows (header excluded), in file order. Empty for other types. */
  readonly rows: readonly TableRow[];
}

export interface DocumentSection {
  /** Heading texts from the top level down to this section. */
  readonly headingPath: readonly string[];
  /** Heading level, 1 for "#"; 0 for text before the first heading (empty headingPath). */
  readonly level: number;
  /** From the start of the heading line to the start of the next heading of any level. */
  readonly range: CharRange;
}

export interface TableRow {
  /** 1-based data row number (the header row is not counted). */
  readonly rowNumber: number;
  readonly range: CharRange;
  readonly cells: Readonly<Record<string, string>>;
}

export interface LoadedDocument {
  readonly source: SourceDocument;
  readonly structure: DocumentStructure;
}

// ---------------------------------------------------------------------------
// Chunks
// ---------------------------------------------------------------------------

export type ChunkId = string;

/** Where a chunk sits in its source. Lines are 1-based and inclusive. */
export interface SourceLocation {
  readonly lineStart: number;
  readonly lineEnd: number;
  /** Page number for paginated sources (an imported PDF), 1-based. */
  readonly page?: number;
  /** Heading path of the Markdown section the chunk starts in. */
  readonly section?: readonly string[];
  /** 1-based CSV data rows covered by the chunk, inclusive. */
  readonly rowStart?: number;
  readonly rowEnd?: number;
}

export interface ChunkMetadata {
  readonly sourceId: SourceId;
  readonly sourceType: SourceType;
  readonly sourceTitle: string;
  readonly location: SourceLocation;
  readonly date: string;
  readonly tags: readonly string[];
  /** Invariant: chunk.text === source.text.slice(range.start, range.end). */
  readonly range: CharRange;
}

export interface Chunk {
  readonly id: ChunkId;
  /** Position of the chunk within its source, starting at 0. */
  readonly index: number;
  readonly text: string;
  readonly metadata: ChunkMetadata;
  /**
   * Optional context a chunker attaches for retrieval only, such as the CSV
   * header row for a chunk made of data rows. Retrievers index
   * `contextPrefix` followed by `text`; evidence coverage and highlighting
   * always use `metadata.range` alone, so the prefix never counts as evidence.
   */
  readonly contextPrefix?: string;
}

// ---------------------------------------------------------------------------
// Tokens
// ---------------------------------------------------------------------------

export interface Token {
  /** Token as produced by the tokenizer (may differ from the surface text, e.g. a BPE piece). */
  readonly text: string;
  /** Span of the input text this token came from. */
  readonly range: CharRange;
  /** Vocabulary id, for tokenizers that have a vocabulary. */
  readonly id?: number;
}

// ---------------------------------------------------------------------------
// Retrieval
// ---------------------------------------------------------------------------

/** How much one query term contributed to a chunk's score (lexical retrievers). */
export interface TermContribution {
  readonly term: string;
  /** Occurrences of the term in the indexed chunk text. */
  readonly tf: number;
  readonly idf: number;
  readonly contribution: number;
}

/** Where a fused (hybrid) candidate stood in one of the fused lists. */
export interface FusionPart {
  readonly retriever: string;
  /** 1-based rank in that list; null when the list did not contain the chunk. */
  readonly rank: number | null;
  readonly score: number | null;
  /** This list's share of the fused score. */
  readonly contribution: number;
}

/** What a reranker changed for one candidate. */
export interface RerankDetail {
  /** Score and rank the retriever gave before reranking. */
  readonly retrievalScore: number;
  readonly retrievalRank: number;
  /** Multiplier applied to the retrieval score (1 = unchanged). */
  readonly factor: number;
  /** Short Turkish explanation of the factor. */
  readonly note: string;
}

export interface ScoredChunk {
  readonly chunk: Chunk;
  readonly score: number;
  /** 1-based rank in the candidate list. */
  readonly rank: number;
  /**
   * Per-term breakdown, when the retriever can explain itself. It sums to
   * the retrieval score: `rerank.retrievalScore` after reranking, else `score`.
   */
  readonly breakdown?: readonly TermContribution[];
  /** Per-list contributions, for retrievers that fuse several rankings. */
  readonly fusion?: readonly FusionPart[];
  /** Present when a reranker re-scored the candidate. */
  readonly rerank?: RerankDetail;
}

/**
 * The full candidate list for a query.
 *
 * Contract: `candidates` holds every chunk the retriever considers a match
 * (for lexical retrievers: score > 0), sorted by score, highest first, with
 * ties broken by source order. The top-k results are the first k
 * candidates. Diagnosis relies on this to tell "never retrieved" apart from
 * "retrieved but ranked below k". A retriever that scores every chunk (a
 * dense vector retriever) must apply its own cut-off so the distinction stays
 * meaningful (see the LSA retriever's similarity cut-off). A reranker
 * returns its output in this same shape.
 */
export interface RetrievalResult {
  readonly query: string;
  /** The query as the retriever saw it after normalisation (e.g. lower-cased, stemmed terms). */
  readonly queryTerms?: readonly string[];
  readonly candidates: readonly ScoredChunk[];
}

// ---------------------------------------------------------------------------
// Evaluation set
// ---------------------------------------------------------------------------

/** A span of a source that contains (part of) the answer. */
export interface EvidenceSpan extends CharRange {
  readonly sourceId: SourceId;
  /** Exact text of the span; must equal source.text.slice(start, end). */
  readonly quote: string;
}

export const QUESTION_TAGS = [
  'lexical',
  'morphology',
  'casing',
  'diacritics',
  'paraphrase',
  'numeric',
  'table',
  'multi-evidence',
  'cross-source',
  'unanswerable',
] as const;

export type QuestionTag = (typeof QUESTION_TAGS)[number];

export interface EvalQuestion {
  readonly id: string;
  readonly question: string;
  /** False when the sources do not contain the answer. */
  readonly answerable: boolean;
  /** Short reference answer written by hand; null when not answerable. */
  readonly answer: string | null;
  /** Empty if and only if the question is not answerable. */
  readonly evidence: readonly EvidenceSpan[];
  readonly tags: readonly QuestionTag[];
}

// ---------------------------------------------------------------------------
// Pipeline stages and diagnosis
// ---------------------------------------------------------------------------

export const PIPELINE_STAGES = [
  'loading',
  'chunking',
  'tokenization',
  'retrieval',
  'reranking',
  'ranking',
  'generation',
  'evaluation',
] as const;

export type PipelineStageId = (typeof PIPELINE_STAGES)[number];

/**
 * Outcome classes for one question (or one evidence span of it).
 *   found               the evidence is covered by a chunk in the top-k
 *   truncated           no chunk covers enough of the evidence span (chunking)
 *   not-retrieved       a covering chunk exists but is not a candidate (retrieval)
 *   ranked-out          a covering chunk is a candidate but ranked below k (ranking)
 *   wrongly-abstained   a covering chunk is a candidate, but the system said
 *                       "not enough information" because the top score was
 *                       below the threshold (ranking)
 *   correctly-abstained unanswerable question, system said "not enough information"
 *   false-evidence      unanswerable question, system still presented chunks as evidence
 * For an answerable question the first five are mutually exclusive per
 * evidence span; for an unanswerable question exactly one of the last two applies.
 */
export type DiagnosisCode =
  | 'found'
  | 'truncated'
  | 'not-retrieved'
  | 'ranked-out'
  | 'wrongly-abstained'
  | 'correctly-abstained'
  | 'false-evidence';

export interface Diagnosis {
  readonly ruleId: string;
  readonly code: DiagnosisCode;
  /** The stage the UI should highlight. */
  readonly stage: PipelineStageId;
  /** Index into question.evidence, or null for question-level outcomes. */
  readonly evidenceIndex: number | null;
  /** One-sentence Turkish explanation shown to the learner. */
  readonly summary: string;
  /** The computed values the summary is based on (e.g. coverage, rank). */
  readonly facts: Readonly<Record<string, number | string | null>>;
}
