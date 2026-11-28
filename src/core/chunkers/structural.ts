import type { Chunker } from '../components';
import { booleanParam, numberParam, resolveParams, type ParamSpec } from '../params';
import type { Chunk, LoadedDocument } from '../types';
import { isWhitespace, makeChunk, trimRange } from './common';

const PARAMS: readonly ParamSpec[] = [
  {
    kind: 'number',
    key: 'maxChars',
    label: 'En büyük parça (karakter)',
    description: 'Bundan uzun bölümler önce paragraf, sonra cümle sınırından bölünür.',
    min: 100,
    max: 4000,
    step: 50,
    default: 1200,
  },
  {
    kind: 'number',
    key: 'rowsPerChunk',
    label: 'CSV: parça başına satır',
    min: 1,
    max: 10,
    step: 1,
    default: 1,
  },
  {
    kind: 'boolean',
    key: 'contextPrefix',
    label: 'Bağlam ön eki',
    description:
      'Markdown parçalarına başlık yolunu, CSV parçalarına sütun adlarını yalnızca getirim için ekler. Ön ek kanıt sayılmaz.',
    default: true,
  },
];

/** Paragraphs shorter than this (e.g. a title line) are merged into the next one. */
export const MIN_PARAGRAPH_CHARS = 80;
export const HEADING_PATH_SEPARATOR = ' › ';

interface Block {
  readonly start: number;
  readonly end: number;
  readonly prefix?: string;
}

function paragraphBlocks(text: string, from: number, to: number): Block[] {
  const blocks: Block[] = [];
  const separator = /\n[ \t]*\n/g;
  separator.lastIndex = from;
  let pieceStart = from;
  let carryStart: number | null = null;
  const pushPiece = (start: number, end: number) => {
    const range = trimRange(text, start, end);
    if (!range) return;
    const blockStart = carryStart ?? range.start;
    if (range.end - range.start < MIN_PARAGRAPH_CHARS) {
      carryStart = blockStart;
      return;
    }
    blocks.push({ start: blockStart, end: range.end });
    carryStart = null;
  };
  for (let match = separator.exec(text); match && match.index < to; match = separator.exec(text)) {
    pushPiece(pieceStart, match.index);
    pieceStart = match.index + match[0].length;
  }
  pushPiece(pieceStart, to);
  if (carryStart !== null) blocks.push({ start: carryStart, end: trimRange(text, carryStart, to)?.end ?? to });
  return blocks;
}

function markdownBlocks(document: LoadedDocument, withPrefix: boolean): Block[] {
  const { text } = document.source;
  const { sections } = document.structure;
  if (sections.length === 0) return paragraphBlocks(text, 0, text.length);

  const blocks: Block[] = [];
  let pendingStart: number | null = null; // headings with no body join the next section
  for (const section of sections) {
    const lineBreak = text.indexOf('\n', section.range.start);
    const bodyStart = lineBreak === -1 || lineBreak > section.range.end ? section.range.end : lineBreak;
    if (section.level > 0 && !text.slice(bodyStart, section.range.end).trim()) {
      pendingStart ??= section.range.start;
      continue;
    }
    const prefix = section.headingPath.join(HEADING_PATH_SEPARATOR);
    const block = { start: pendingStart ?? section.range.start, end: section.range.end };
    blocks.push(withPrefix && prefix ? { ...block, prefix } : block);
    pendingStart = null;
  }
  if (pendingStart !== null) blocks.push({ start: pendingStart, end: text.length });
  return blocks;
}

function csvBlocks(document: LoadedDocument, rowsPerChunk: number, withPrefix: boolean): Block[] {
  const { text } = document.source;
  const { rows } = document.structure;
  // Everything before the first data row is the header (robust to a quoted
  // line break in a column name or blank lines before it).
  const header = text.slice(0, rows[0]?.range.start ?? text.length).trim();
  const blocks: Block[] = [];
  for (let i = 0; i < rows.length; i += rowsPerChunk) {
    const group = rows.slice(i, i + rowsPerChunk);
    const block = { start: group[0]!.range.start, end: group.at(-1)!.range.end };
    blocks.push(withPrefix && header ? { ...block, prefix: header } : block);
  }
  return blocks;
}

type CutKind = 'paragraph' | 'sentence' | 'space';

function isCut(text: string, i: number, kind: CutKind): boolean {
  switch (kind) {
    case 'paragraph':
      return text[i] === '\n' && text[i + 1] === '\n';
    case 'sentence':
      return isWhitespace(text[i]) && /[.!?…]/.test(text[i - 1] ?? '');
    case 'space':
      return isWhitespace(text[i]);
  }
}

/** Splits [start, end) into pieces of at most maxChars, preferring natural boundaries. */
export function splitLongRange(text: string, start: number, end: number, maxChars: number): [number, number][] {
  const pieces: [number, number][] = [];
  let s = start;
  while (end - s > maxChars) {
    const limit = s + maxChars;
    let cut = -1;
    for (const kind of ['paragraph', 'sentence', 'space'] as const) {
      for (let i = limit; i > s; i -= 1) {
        if (isCut(text, i, kind)) {
          cut = i;
          break;
        }
      }
      if (cut !== -1) break;
    }
    if (cut === -1) cut = limit;
    pieces.push([s, cut]);
    s = cut;
    while (s < end && isWhitespace(text[s])) s += 1;
  }
  if (s < end) pieces.push([s, end]);
  return pieces;
}

export function chunkStructural(
  document: LoadedDocument,
  maxChars: number,
  rowsPerChunk: number,
  withPrefix: boolean,
): Chunk[] {
  const { text, type } = document.source;
  const blocks =
    type === 'csv'
      ? csvBlocks(document, rowsPerChunk, withPrefix)
      : type === 'markdown'
        ? markdownBlocks(document, withPrefix)
        : paragraphBlocks(text, 0, text.length);

  const chunks: Chunk[] = [];
  for (const block of blocks) {
    for (const [start, end] of splitLongRange(text, block.start, block.end, maxChars)) {
      const range = trimRange(text, start, end);
      if (range) chunks.push(makeChunk(document, chunks.length, range, block.prefix));
    }
  }
  return chunks;
}

export const structuralChunker: Chunker = {
  id: 'structural',
  label: 'Yapısal (başlık tabanlı)',
  description:
    'Belgenin kendi yapısını izler: Markdown’da her başlık ve altındaki metin bir parçadır, CSV’de satırlar, düz metinde paragraflar. Çok uzun bölümler paragraf ya da cümle sınırından bölünür; başlık gibi çok kısa paragraflar sonrakiyle birleştirilir. CSV’nin sütun adları satırı ayrı bir parça olmaz; bağlam ön eki açıkken her parçaya yalnızca getirim için eklenir.',
  implementation: 'real',
  params: PARAMS,
  chunk(document, values) {
    const p = resolveParams(PARAMS, values);
    return chunkStructural(
      document,
      numberParam(p, 'maxChars'),
      numberParam(p, 'rowsPerChunk'),
      booleanParam(p, 'contextPrefix'),
    );
  },
};
