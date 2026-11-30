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

/** Test helper: a chunk whose text is `text`, placed at `start` in source `sourceId`. */
export function textChunk(
  id: string,
  text: string,
  options: { start?: number; sourceId?: string; sourceType?: Chunk['metadata']['sourceType']; contextPrefix?: string } = {},
): Chunk {
  const start = options.start ?? 0;
  const base: Chunk = {
    id,
    index: 0,
    text,
    metadata: {
      sourceId: options.sourceId ?? 's',
      sourceType: options.sourceType ?? 'text',
      sourceTitle: 'Kaynak',
      location: { lineStart: 1, lineEnd: 1 },
      date: '2026-01-01',
      tags: [],
      range: { start, end: start + text.length },
    },
  };
  return options.contextPrefix ? { ...base, contextPrefix: options.contextPrefix } : base;
}
