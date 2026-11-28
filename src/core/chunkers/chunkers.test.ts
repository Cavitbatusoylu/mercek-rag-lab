import { describe, expect, it } from 'vitest';
import { SOURCES } from '../../data/sources';
import { csvLoader, markdownLoader, textLoader } from '../loaders/loaders';
import { computeLineStarts, lineAt } from '../loaders/lines';
import type { Chunk, LoadedDocument, SourceDocument } from '../types';
import { isWhitespace } from './common';
import { chunkFixedSize, fixedSizeChunker } from './fixedSize';
import { chunkStructural, HEADING_PATH_SEPARATOR, MIN_PARAGRAPH_CHARS, structuralChunker } from './structural';

const LOADERS = { text: textLoader, markdown: markdownLoader, csv: csvLoader };
const load = (source: SourceDocument): LoadedDocument => LOADERS[source.type].load(source);
const DOCS = SOURCES.map(load);
const doc = (type: SourceDocument['type']) => DOCS.find((d) => d.source.type === type)!;

function expectValidChunks(document: LoadedDocument, chunks: readonly Chunk[], exemptUntil = 0) {
  const { text } = document.source;
  const starts = computeLineStarts(text);
  const covered = new Uint8Array(text.length);
  chunks.forEach((chunk, i) => {
    const { range } = chunk.metadata;
    expect(chunk.index).toBe(i);
    expect(chunk.id).toBe(`${document.source.id}:${i}`);
    expect(range.start).toBeGreaterThanOrEqual(0);
    expect(range.end).toBeLessThanOrEqual(text.length);
    expect(range.start).toBeLessThan(range.end);
    expect(chunk.text).toBe(text.slice(range.start, range.end));
    expect(chunk.text).toBe(chunk.text.trim());
    expect(chunk.metadata).toMatchObject({
      sourceId: document.source.id,
      sourceType: document.source.type,
      sourceTitle: document.source.title,
      date: document.source.date,
      tags: document.source.tags,
    });
    expect(chunk.metadata.location.lineStart).toBe(lineAt(starts, range.start));
    expect(chunk.metadata.location.lineEnd).toBe(lineAt(starts, range.end - 1));
    covered.fill(1, range.start, range.end);
  });
  // Nothing but whitespace may be left out (apart from an exempt prefix).
  for (let i = exemptUntil; i < text.length; i += 1) {
    if (!covered[i] && !isWhitespace(text[i])) throw new Error(`Offset ${i} (${JSON.stringify(text[i])}) is not in any chunk`);
  }
}

describe.each(DOCS.map((d) => [d.source.id, d] as const))('invariants on %s', (_id, document) => {
  it.each([
    ['fixed 300/60', fixedSizeChunker, {}],
    ['fixed 120/0 no snapping', fixedSizeChunker, { size: 120, overlap: 0, snapToWords: false }],
    ['fixed 80/40', fixedSizeChunker, { size: 80, overlap: 40 }],
    ['structural defaults', structuralChunker, {}],
    ['structural small', structuralChunker, { maxChars: 150, rowsPerChunk: 3, contextPrefix: false }],
  ])('%s produces exact, located chunks covering all text', (_label, chunker, params) => {
    // The structural chunker turns the CSV header row into retrieval context
    // instead of a chunk, so the header line is exempt for it.
    const headerEnd = document.source.text.indexOf('\n');
    const exempt = chunker === structuralChunker && document.source.type === 'csv' ? headerEnd : 0;
    expectValidChunks(document, chunker.chunk(document, params), exempt);
  });
});

describe('fixed-size chunker', () => {
  const text = 'a'.repeat(1000);
  const synthetic: LoadedDocument = { source: { ...SOURCES[0]!, text }, structure: { lineStarts: [0], sections: [], rows: [] } };

  it('steps by size − overlap without snapping', () => {
    const ranges = chunkFixedSize(synthetic, 100, 20, false).map((c) => [c.metadata.range.start, c.metadata.range.end]);
    expect(ranges).toHaveLength(13);
    expect(ranges.slice(0, 3)).toEqual([[0, 100], [80, 180], [160, 260]]);
    expect(ranges.at(-1)).toEqual([960, 1000]);
  });

  it('limits overlap to half of the chunk size', () => {
    const ranges = chunkFixedSize(synthetic, 100, 90, false).map((c) => c.metadata.range.start);
    expect(ranges.slice(0, 3)).toEqual([0, 50, 100]);
  });

  it('never exceeds the size and never splits a word when snapping', () => {
    const document = doc('text');
    const { text: source } = document.source;
    for (const chunk of fixedSizeChunker.chunk(document, { size: 200, overlap: 40 })) {
      const { start, end } = chunk.metadata.range;
      expect(end - start).toBeLessThanOrEqual(200);
      expect(start === 0 || isWhitespace(source[start - 1])).toBe(true);
      expect(end === source.length || isWhitespace(source[end])).toBe(true);
    }
  });

  it('consecutive chunks overlap when overlap > 0', () => {
    const chunks = fixedSizeChunker.chunk(doc('text'), { size: 300, overlap: 60 });
    for (let i = 1; i < chunks.length; i += 1) {
      expect(chunks[i]!.metadata.range.start).toBeLessThan(chunks[i - 1]!.metadata.range.end);
    }
  });
});

describe('structural chunker', () => {
  it('Markdown: one chunk per section, empty parent headings joined to their first child', () => {
    const chunks = structuralChunker.chunk(doc('markdown'), {});
    for (const chunk of chunks) expect(chunk.text).toMatch(/^#{1,6} /);
    const membership = chunks.find((c) => c.text.startsWith('## Üyelik'))!;
    expect(membership.text.startsWith('## Üyelik\n\n### Kimler üye olabilir?')).toBe(true);
    expect(membership.contextPrefix).toBe(
      ['Yelkaya Arıcılık Kooperatifi Üye El Kitabı', 'Üyelik', 'Kimler üye olabilir?'].join(HEADING_PATH_SEPARATOR),
    );
    // Location names the section the chunk starts in.
    expect(membership.metadata.location.section).toEqual(['Yelkaya Arıcılık Kooperatifi Üye El Kitabı', 'Üyelik']);
  });

  it('Markdown: the prefix can be turned off', () => {
    for (const chunk of structuralChunker.chunk(doc('markdown'), { contextPrefix: false })) {
      expect(chunk.contextPrefix).toBeUndefined();
    }
  });

  it('CSV: groups rows and carries the header as retrieval-only context', () => {
    const one = structuralChunker.chunk(doc('csv'), {});
    expect(one).toHaveLength(20);
    expect(one[0]!.contextPrefix).toBe('kovan_no,tarih,mevki,ana_ari,cerceve,varroa_yuzde,tahmini_bal_kg,not');
    expect(one[7]!.metadata.location).toMatchObject({ rowStart: 8, rowEnd: 8 });
    const three = structuralChunker.chunk(doc('csv'), { rowsPerChunk: 3 });
    expect(three).toHaveLength(7);
    expect(three.at(-1)!.metadata.location).toMatchObject({ rowStart: 19, rowEnd: 20 });
  });

  it('CSV: takes the whole header record as prefix, even with a quoted line break', () => {
    const text = 'kovan_no,"not\nalanı"\nYK-01,Güçlü koloni\n';
    const csv = { ...SOURCES.find((s) => s.type === 'csv')!, text };
    const [first] = structuralChunker.chunk(csvLoader.load(csv), {});
    expect(first!.contextPrefix).toBe('kovan_no,"not\nalanı"');
    expect(first!.text).toBe('YK-01,Güçlü koloni');
  });

  it('plain text: one chunk per paragraph, with the short title merged into the first', () => {
    const chunks = structuralChunker.chunk(doc('text'), {});
    expect(chunks).toHaveLength(10);
    expect(chunks[0]!.text.startsWith('Bal Arısı Kolonisinin Yaşamı\n\nBir bal arısı kolonisi')).toBe(true);
    for (const chunk of chunks.slice(1)) expect(chunk.text.length).toBeGreaterThanOrEqual(MIN_PARAGRAPH_CHARS);
  });

  it('splits long blocks at sentence ends, within maxChars', () => {
    const chunks = chunkStructural(doc('text'), 200, 1, true);
    for (const chunk of chunks) expect(chunk.text.length).toBeLessThanOrEqual(200);
    const sentenceEnds = chunks.filter((chunk) => /[.!?…]$/.test(chunk.text)).length;
    expect(sentenceEnds / chunks.length).toBeGreaterThan(0.8);
  });
});
