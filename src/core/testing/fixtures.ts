import type { Chunk, EvalQuestion } from '../types';

/** Test helpers: a chunk of source "s" (or another) covering [start, end). */
export function testChunk(id: string, start: number, end: number, sourceId = 's'): Chunk {
  return {
    id,
    index: 0,
    text: 'x'.repeat(end - start),
    metadata: {
      sourceId,
      sourceType: 'text',
      sourceTitle: 'Kaynak',
      location: { lineStart: 1, lineEnd: 1 },
      date: '2026-01-01',
      tags: [],
      range: { start, end },
    },
  };
}

/** A question with the given evidence ranges; no evidence means unanswerable. */
export function testQuestion(evidence: [number, number][], sourceId = 's'): EvalQuestion {
  return {
    id: 'q01',
    question: 'soru',
    answerable: evidence.length > 0,
    answer: evidence.length > 0 ? 'cevap' : null,
    evidence: evidence.map(([start, end]) => ({ sourceId, start, end, quote: 'x'.repeat(end - start) })),
    tags: evidence.length > 0 ? [] : ['unanswerable'],
  };
}
