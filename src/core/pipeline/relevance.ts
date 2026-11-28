import type { EvaluationInput } from '../components';
import type { CharRange, Chunk, EvalQuestion, EvidenceSpan, ScoredChunk } from '../types';

/**
 * Relevance judging: how chunks relate to a question's evidence spans.
 *
 *   coverage(chunk, span) = |chunk range ∩ span| / |span|   (0 for another source)
 *
 * A chunk COVERS a span when coverage ≥ minCoverage. A chunk is RELEVANT to
 * a question when it covers at least one of its spans; its gain (graded
 * relevance) is its highest coverage of a covered span, so a chunk with the
 * whole span (1.0) ranks above one that cut the last words off (e.g. 0.85).
 *
 * Truncated evidence must not disappear from the metrics: when no chunk
 * covers a span, that span is counted as one relevant item with gain 1 that
 * no ranking can contain. Recall, MRR and nDCG therefore drop when chunking
 * cuts the evidence, instead of the question silently becoming "undefined".
 */

export function overlapLength(a: CharRange, b: CharRange): number {
  return Math.max(0, Math.min(a.end, b.end) - Math.max(a.start, b.start));
}

export function coverage(chunk: Chunk, span: EvidenceSpan): number {
  if (chunk.metadata.sourceId !== span.sourceId) return 0;
  return overlapLength(chunk.metadata.range, span) / (span.end - span.start);
}

export interface EvidenceJudgement {
  readonly evidenceIndex: number;
  readonly span: EvidenceSpan;
  /** Highest coverage any chunk reaches for this span (0 if none overlaps). */
  readonly bestCoverage: number;
  /** The chunk reaching bestCoverage (first in corpus order on ties), if any overlaps. */
  readonly bestChunk: Chunk | null;
  /** Chunks with coverage ≥ minCoverage, in corpus order. */
  readonly coveringChunks: readonly Chunk[];
}

export function judgeEvidence(
  question: EvalQuestion,
  chunks: readonly Chunk[],
  minCoverage: number,
): EvidenceJudgement[] {
  return question.evidence.map((span, evidenceIndex) => {
    let bestCoverage = 0;
    let bestChunk: Chunk | null = null;
    const coveringChunks: Chunk[] = [];
    for (const chunk of chunks) {
      const value = coverage(chunk, span);
      if (value > bestCoverage) {
        bestCoverage = value;
        bestChunk = chunk;
      }
      if (value >= minCoverage && value > 0) coveringChunks.push(chunk);
    }
    return { evidenceIndex, span, bestCoverage, bestChunk, coveringChunks };
  });
}

/** Graded relevance of a chunk for a question; 0 when it covers no span. */
export function chunkGain(chunk: Chunk, question: EvalQuestion, minCoverage: number): number {
  let gain = 0;
  for (const span of question.evidence) {
    const value = coverage(chunk, span);
    if (value >= minCoverage && value > gain) gain = value;
  }
  return gain;
}

/** Gain given to a span that no chunk covers (it can never be retrieved). */
export const UNREACHABLE_EVIDENCE_GAIN = 1;

/**
 * Builds the metric input for one question.
 * `ranking` is what the system put forward (empty when it abstained).
 */
export function buildEvaluationInput(
  question: EvalQuestion,
  chunks: readonly Chunk[],
  ranking: readonly ScoredChunk[],
  minCoverage: number,
): EvaluationInput {
  const relevantGains = chunks.map((chunk) => chunkGain(chunk, question, minCoverage)).filter((gain) => gain > 0);
  for (const judgement of judgeEvidence(question, chunks, minCoverage)) {
    if (judgement.coveringChunks.length === 0) relevantGains.push(UNREACHABLE_EVIDENCE_GAIN);
  }
  return {
    gains: ranking.map((entry) => chunkGain(entry.chunk, question, minCoverage)),
    relevantGains,
  };
}
