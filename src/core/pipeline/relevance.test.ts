import { describe, expect, it } from 'vitest';
import { ndcgAtK, recallAtK, reciprocalRank } from '../evaluators/metrics';
import { testChunk, testQuestion } from '../testing/fixtures';
import type { Chunk, ScoredChunk } from '../types';
import { buildEvaluationInput, chunkGain, coverage, judgeEvidence, overlapLength, UNREACHABLE_EVIDENCE_GAIN } from './relevance';

const scored = (chunks: Chunk[]): ScoredChunk[] => chunks.map((chunk, i) => ({ chunk, score: 10 - i, rank: i + 1 }));

describe('coverage', () => {
  it('measures the share of the span inside the chunk', () => {
    expect(overlapLength({ start: 0, end: 10 }, { start: 5, end: 20 })).toBe(5);
    expect(overlapLength({ start: 0, end: 5 }, { start: 5, end: 9 })).toBe(0);
    const [span] = testQuestion([[100, 200]]).evidence;
    expect(coverage(testChunk('a', 0, 150), span!)).toBe(0.5);
    expect(coverage(testChunk('b', 90, 210), span!)).toBe(1);
    expect(coverage(testChunk('c', 90, 210, 'other'), span!)).toBe(0);
  });
});

describe('judgeEvidence and chunkGain', () => {
  const question = testQuestion([[100, 200]]);
  const chunks = [testChunk('a', 0, 120), testChunk('b', 110, 300), testChunk('c', 80, 260)];

  it('finds the best chunk and the covering chunks', () => {
    const [judgement] = judgeEvidence(question, chunks, 0.8);
    expect(judgement!.bestCoverage).toBe(1);
    expect(judgement!.bestChunk!.id).toBe('c');
    expect(judgement!.coveringChunks.map((c) => c.id)).toEqual(['b', 'c']); // b covers 0.9
  });

  it('grades a chunk by its coverage, 0 below the threshold', () => {
    expect(chunkGain(chunks[0]!, question, 0.8)).toBe(0); // 0.2
    expect(chunkGain(chunks[1]!, question, 0.8)).toBe(0.9);
    expect(chunkGain(chunks[2]!, question, 0.8)).toBe(1);
  });
});

describe('buildEvaluationInput', () => {
  it('lists every relevant chunk and grades the ranking', () => {
    const question = testQuestion([[100, 200]]);
    const chunks = [testChunk('a', 0, 120), testChunk('b', 110, 300), testChunk('c', 80, 260)];
    const input = buildEvaluationInput(question, chunks, scored([chunks[0]!, chunks[2]!]), 0.8);
    expect(input).toEqual({ gains: [0, 1], relevantGains: [0.9, 1] });
  });

  it('counts truncated evidence as a relevant item no ranking can contain', () => {
    // Evidence [100, 200) is split evenly between two chunks: neither covers 80 %.
    const question = testQuestion([[100, 200]]);
    const chunks = [testChunk('a', 0, 150), testChunk('b', 150, 300)];
    const input = buildEvaluationInput(question, chunks, scored(chunks), 0.8);
    expect(input).toEqual({ gains: [0, 0], relevantGains: [UNREACHABLE_EVIDENCE_GAIN] });
    // So the metrics report a failure instead of "undefined".
    expect(recallAtK(input, 5)).toBe(0);
    expect(reciprocalRank(input)).toBe(0);
    expect(ndcgAtK(input, 5)).toBe(0);
  });

  it('gives no relevant items to an unanswerable question (metrics undefined)', () => {
    const input = buildEvaluationInput(testQuestion([]), [testChunk('a', 0, 10)], [], 0.8);
    expect(input).toEqual({ gains: [], relevantGains: [] });
    expect(recallAtK(input, 5)).toBeNull();
  });

  it('always produces input the metrics accept (gains ⊆ relevant grades)', () => {
    const question = testQuestion([[10, 40], [100, 200]]);
    const chunks = [testChunk('a', 0, 50), testChunk('b', 90, 180), testChunk('c', 95, 205), testChunk('d', 300, 400)];
    const input = buildEvaluationInput(question, chunks, scored([chunks[3]!, chunks[2]!, chunks[1]!, chunks[0]!]), 0.8);
    expect(() => ndcgAtK(input, 4)).not.toThrow();
    expect(ndcgAtK(input, 4)!).toBeLessThanOrEqual(1);
  });
});
