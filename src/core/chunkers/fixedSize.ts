import type { Chunker } from '../components';
import { booleanParam, numberParam, resolveParams, type ParamSpec } from '../params';
import type { Chunk, LoadedDocument } from '../types';
import { isWhitespace, makeChunk, trimRange } from './common';

const PARAMS: readonly ParamSpec[] = [
  {
    kind: 'number',
    key: 'size',
    label: 'Parça boyutu (karakter)',
    min: 50,
    max: 2000,
    step: 10,
    default: 300,
  },
  {
    kind: 'number',
    key: 'overlap',
    label: 'Örtüşme (karakter)',
    description: 'Ardışık iki parçanın paylaştığı karakter sayısı. Parça boyutunun yarısını geçemez.',
    min: 0,
    max: 1000,
    step: 10,
    default: 60,
  },
  {
    kind: 'boolean',
    key: 'snapToWords',
    label: 'Sözcükleri bölme',
    description: 'Açıkken parça sınırları en yakın boşluğa çekilir; sözcükler ikiye bölünmez.',
    default: true,
  },
];

function skipWhitespace(text: string, from: number): number {
  let i = from;
  while (i < text.length && isWhitespace(text[i])) i += 1;
  return i;
}

export function chunkFixedSize(
  document: LoadedDocument,
  size: number,
  requestedOverlap: number,
  snapToWords: boolean,
): Chunk[] {
  const { text } = document.source;
  const overlap = Math.min(requestedOverlap, Math.floor(size / 2));
  const chunks: Chunk[] = [];
  let start = skipWhitespace(text, 0);

  while (start < text.length) {
    let end = Math.min(start + size, text.length);
    const cutsWord = end < text.length && !isWhitespace(text[end]) && !isWhitespace(text[end - 1]);
    if (snapToWords && cutsWord) {
      let cut = end - 1;
      while (cut > start && !isWhitespace(text[cut])) cut -= 1;
      if (cut > start) end = cut; // otherwise the word is longer than a chunk: cut it
    }

    const range = trimRange(text, start, end);
    if (range) chunks.push(makeChunk(document, chunks.length, range));
    if (end >= text.length) break;

    let next = Math.max(end - overlap, start + 1);
    if (snapToWords && !isWhitespace(text[next - 1]) && !isWhitespace(text[next])) {
      // Start the next chunk at a word boundary, but never skip text the
      // current chunk did not include.
      let wordEnd = next;
      while (wordEnd < text.length && !isWhitespace(text[wordEnd])) wordEnd += 1;
      if (wordEnd <= end) next = wordEnd;
    }
    start = skipWhitespace(text, next);
  }
  return chunks;
}

export const fixedSizeChunker: Chunker = {
  id: 'fixed-size',
  label: 'Sabit boyut + örtüşme',
  description:
    'Metni belge yapısına bakmadan eşit uzunlukta parçalara böler; ardışık parçalar belirtilen kadar örtüşür. Örtüşme, sınırda kalan bilginin iki parçadan birinde bütün olarak bulunma şansını artırır.',
  implementation: 'real',
  params: PARAMS,
  chunk(document, values) {
    const p = resolveParams(PARAMS, values);
    return chunkFixedSize(document, numberParam(p, 'size'), numberParam(p, 'overlap'), booleanParam(p, 'snapToWords'));
  },
};
