import { lineAt } from '../loaders/lines';
import type { CharRange, Chunk, LoadedDocument, SourceLocation } from '../types';

export function isWhitespace(char: string | undefined): boolean {
  return char !== undefined && /\s/.test(char);
}

/** Moves the bounds inward past whitespace; null if nothing but whitespace remains. */
export function trimRange(text: string, start: number, end: number): CharRange | null {
  let s = start;
  let e = end;
  while (s < e && isWhitespace(text[s])) s += 1;
  while (e > s && isWhitespace(text[e - 1])) e -= 1;
  return s < e ? { start: s, end: e } : null;
}

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

/** Lines, Markdown section and CSV rows covered by `range`. */
export function locate(document: LoadedDocument, range: CharRange): SourceLocation {
  const { lineStarts, sections, rows } = document.structure;
  const location: Mutable<SourceLocation> = {
    lineStart: lineAt(lineStarts, range.start),
    lineEnd: lineAt(lineStarts, range.end - 1),
  };
  const section = sections.findLast((candidate) => candidate.range.start <= range.start);
  if (section && section.headingPath.length > 0) location.section = section.headingPath;
  const covered = rows.filter((row) => row.range.start < range.end && row.range.end > range.start);
  const first = covered[0];
  const last = covered.at(-1);
  if (first && last) {
    location.rowStart = first.rowNumber;
    location.rowEnd = last.rowNumber;
  }
  return location;
}

/** Builds a chunk whose text is exactly the source slice at `range`. */
export function makeChunk(
  document: LoadedDocument,
  index: number,
  range: CharRange,
  contextPrefix?: string,
): Chunk {
  const { source } = document;
  const chunk: Chunk = {
    id: `${source.id}:${index}`,
    index,
    text: source.text.slice(range.start, range.end),
    metadata: {
      sourceId: source.id,
      sourceType: source.type,
      sourceTitle: source.title,
      location: locate(document, range),
      date: source.date,
      tags: source.tags,
      range,
    },
  };
  return contextPrefix ? { ...chunk, contextPrefix } : chunk;
}
