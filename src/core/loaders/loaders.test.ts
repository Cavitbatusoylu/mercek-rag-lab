import { describe, expect, it } from 'vitest';
import { SOURCES } from '../../data/sources';
import { createCoreRegistries } from '../registry';
import type { SourceDocument } from '../types';
import { parseCsv } from './csv';
import { computeLineStarts, lineAt } from './lines';
import { csvLoader, findLoader, markdownLoader, parseMarkdownSections, textLoader } from './loaders';

const source = (type: SourceDocument['type']) => SOURCES.find((s) => s.type === type)!;

describe('lines', () => {
  it('computes line starts without a phantom line after a trailing newline', () => {
    expect(computeLineStarts('ab\ncd\n')).toEqual([0, 3]);
    expect(computeLineStarts('')).toEqual([0]);
  });

  it('maps offsets to 1-based lines', () => {
    const starts = computeLineStarts('ab\ncd\nef');
    expect([0, 1, 2, 3, 5, 6, 7].map((offset) => lineAt(starts, offset))).toEqual([1, 1, 1, 2, 2, 3, 3]);
  });
});

describe('parseMarkdownSections', () => {
  it('builds heading paths and contiguous ranges for the handbook', () => {
    const { text } = source('markdown');
    const sections = parseMarkdownSections(text);
    expect(sections[0]).toMatchObject({ level: 1, headingPath: ['Yelkaya Arıcılık Kooperatifi Üye El Kitabı'] });
    expect(sections[0]!.range.start).toBe(0);
    expect(sections.at(-1)!.range.end).toBe(text.length);
    for (let i = 1; i < sections.length; i += 1) {
      expect(sections[i]!.range.start).toBe(sections[i - 1]!.range.end);
      expect(text.slice(sections[i]!.range.start)).toMatch(/^#{1,6} /);
    }
    const aidat = sections.find((s) => s.headingPath.at(-1) === 'Aidat');
    expect(aidat?.headingPath).toEqual(['Yelkaya Arıcılık Kooperatifi Üye El Kitabı', 'Üyelik', 'Aidat']);
    expect(aidat?.level).toBe(3);
  });

  it('ignores "#" lines inside fenced code and records text before the first heading', () => {
    const text = 'Giriş metni.\n\n# Başlık\n\n```\n# kod yorumu\n```\n\n### Alt\n';
    const sections = parseMarkdownSections(text);
    expect(sections.map((s) => [s.level, s.headingPath.join('/')])).toEqual([
      [0, ''],
      [1, 'Başlık'],
      [3, 'Başlık/Alt'],
    ]);
  });

  it('closes a fence only with the same character, at least as long', () => {
    const text = '# A\n\n````\n~~~\n# içeride\n```\n# hâlâ içeride\n````\n\n## B\n';
    expect(parseMarkdownSections(text).map((s) => s.headingPath.join('/'))).toEqual(['A', 'A/B']);
  });

  it('strips closing hashes from headings', () => {
    expect(parseMarkdownSections('## Teslim ##\n')[0]!.headingPath).toEqual(['Teslim']);
  });
});

describe('parseCsv', () => {
  it('handles quoted commas, escaped quotes, line breaks in quotes and blank lines', () => {
    const text = 'a,b\n"x, y","say ""bal"""\n\n"çok\nsatır",2\n';
    expect(parseCsv(text).map((record) => record.fields)).toEqual([
      ['a', 'b'],
      ['x, y', 'say "bal"'],
      ['çok\nsatır', '2'],
    ]);
  });

  it('reports each record range without its line break', () => {
    const text = 'a,b\n1,2';
    expect(parseCsv(text).map((r) => text.slice(r.range.start, r.range.end))).toEqual(['a,b', '1,2']);
  });

  it('tolerates CRLF line endings without phantom blank rows', () => {
    const text = 'a,b\r\n1,2\r\n\r\n3,4\r\n';
    const records = parseCsv(text);
    expect(records.map((r) => r.fields)).toEqual([['a', 'b'], ['1', '2'], ['3', '4']]);
    expect(records.map((r) => text.slice(r.range.start, r.range.end))).toEqual(['a,b', '1,2', '3,4']);
  });

  it('rejects an unterminated quote', () => {
    expect(() => parseCsv('"açık')).toThrow();
  });
});

describe('loaders', () => {
  it('text loader records lines only', () => {
    const doc = textLoader.load(source('text'));
    expect(doc.structure.lineStarts.length).toBe(source('text').text.trimEnd().split('\n').length);
    expect(doc.structure.sections).toEqual([]);
    expect(doc.structure.rows).toEqual([]);
  });

  it('CSV loader returns every data row with cells and exact ranges', () => {
    const csv = source('csv');
    const { rows } = csvLoader.load(csv).structure;
    expect(rows).toHaveLength(20);
    expect(rows[2]).toMatchObject({ rowNumber: 3, cells: { kovan_no: 'YK-03', ana_ari: 'yok', not: 'Ana arı kaybı, yeni ana verildi' } });
    const lines = csv.text.trimEnd().split('\n').slice(1);
    rows.forEach((row, i) => expect(csv.text.slice(row.range.start, row.range.end)).toBe(lines[i]));
  });

  it('Markdown loader exposes the sections', () => {
    expect(markdownLoader.load(source('markdown')).structure.sections.length).toBeGreaterThan(10);
  });

  it('findLoader picks the loader for a source type', () => {
    const registries = createCoreRegistries();
    registries.loaders.register(textLoader).register(markdownLoader).register(csvLoader);
    expect(findLoader(registries.loaders, 'csv')).toBe(csvLoader);
    expect(() => findLoader(createCoreRegistries().loaders, 'csv')).toThrow(/No loader/);
  });
});
