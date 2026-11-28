import { describe, expect, it } from 'vitest';
import catalogJson from './sources/sources.json';
import { buildSources, parseSourceCatalog, SOURCE_FILES, SOURCES } from './sources';

/** Minimal RFC 4180 field counter, only to check the sample file is well formed. */
function countCsvFields(line: string): number {
  let fields = 1;
  let quoted = false;
  for (const char of line) {
    if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) fields += 1;
  }
  if (quoted) throw new Error(`Unclosed quote in: ${line}`);
  return fields;
}

describe('source catalog', () => {
  it('has exactly one plain text, one Markdown and one CSV source', () => {
    expect(SOURCES.map((source) => source.type).sort()).toEqual(['csv', 'markdown', 'text']);
  });

  it('lists every bundled file and only bundled files', () => {
    expect(SOURCES.map((source) => source.fileName).sort()).toEqual(Object.keys(SOURCE_FILES).sort());
  });

  it('stores canonical text (LF line endings, NFC) ending with a newline', () => {
    for (const source of SOURCES) {
      expect(source.text, source.id).not.toContain('\r');
      expect(source.text, source.id).toBe(source.text.normalize('NFC'));
      expect(source.text.endsWith('\n'), source.id).toBe(true);
      expect(source.text.trim().length, source.id).toBeGreaterThan(500);
    }
  });

  it('marks the invented organisation as fictional', () => {
    const fictional = SOURCES.filter((source) => source.type !== 'text');
    for (const source of fictional) expect(source.tags, source.id).toContain('kurgusal');
    const handbook = SOURCES.find((source) => source.type === 'markdown');
    expect(handbook?.text).toContain('kurgusal');
  });

  it('Markdown source has headings at several levels', () => {
    const markdown = SOURCES.find((source) => source.type === 'markdown')!;
    const levels = new Set(
      markdown.text.split('\n').flatMap((line) => /^(#{1,6}) /.exec(line)?.[1]?.length ?? []),
    );
    expect([...levels].sort()).toEqual([1, 2, 3]);
  });

  it('CSV source is rectangular (every row has as many fields as the header)', () => {
    const csv = SOURCES.find((source) => source.type === 'csv')!;
    const lines = csv.text.trimEnd().split('\n');
    const width = countCsvFields(lines[0]!);
    expect(width).toBe(8);
    expect(lines.length - 1).toBe(20);
    for (const line of lines) expect(countCsvFields(line), line).toBe(width);
  });
});

describe('parseSourceCatalog', () => {
  const valid = parseSourceCatalog(catalogJson)[0]!;

  it('accepts the bundled catalog', () => {
    expect(valid.id).toBe('bal-arisi');
  });

  it.each([
    ['not an array', {}],
    ['bad id', [{ ...valid, id: 'Bal Arısı' }]],
    ['duplicate id', [valid, valid]],
    ['unknown type', [{ ...valid, type: 'pdf' }]],
    ['bad date', [{ ...valid, date: '2026-13-45' }]],
    ['non-string tag', [{ ...valid, tags: [1] }]],
    ['missing description', [{ ...valid, description: ' ' }]],
  ])('rejects %s', (_label, input) => {
    expect(() => parseSourceCatalog(input)).toThrow();
  });
});

describe('buildSources', () => {
  it('fails loudly when a catalogued file is missing', () => {
    const [meta] = parseSourceCatalog(catalogJson);
    expect(() => buildSources([meta!], {})).toThrow(/missing/);
  });

  it('canonicalises file contents', () => {
    const [meta] = parseSourceCatalog(catalogJson);
    const [source] = buildSources([meta!], { [meta!.fileName]: '﻿a\r\nb' });
    expect(source!.text).toBe('a\nb');
  });
});
