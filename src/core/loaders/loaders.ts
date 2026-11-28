import type { Loader } from '../components';
import type { Registry } from '../registry';
import type { DocumentSection, LoadedDocument, SourceDocument, SourceType, TableRow } from '../types';
import { parseCsv } from './csv';
import { computeLineStarts } from './lines';

function loaded(source: SourceDocument, structure: Partial<LoadedDocument['structure']> = {}): LoadedDocument {
  return {
    source,
    structure: {
      lineStarts: computeLineStarts(source.text),
      sections: structure.sections ?? [],
      rows: structure.rows ?? [],
    },
  };
}

export const textLoader: Loader = {
  id: 'text',
  label: 'Düz metin yükleyici',
  description: 'Metni olduğu gibi alır ve satırların konumunu kaydeder. Paragraf ya da başlık bilgisi çıkarmaz.',
  implementation: 'real',
  params: [],
  sourceType: 'text',
  load: (source) => loaded(source),
};

const ATX_HEADING = /^ {0,3}(#{1,6})[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;

/**
 * ATX headings ("#", "##" ...) outside fenced code blocks. A fence is
 * closed only by the same character repeated at least as many times
 * (CommonMark). Setext headings (underlined with === or ---) are not
 * recognised.
 */
export function parseMarkdownSections(text: string): DocumentSection[] {
  const headings: { start: number; level: number; title: string }[] = [];
  let openFence: string | null = null;
  let offset = 0;
  for (const line of text.split('\n')) {
    const fence = FENCE.exec(line)?.[1];
    if (fence && openFence === null) openFence = fence;
    else if (fence && openFence && fence[0] === openFence[0] && fence.length >= openFence.length) openFence = null;
    else if (openFence === null) {
      const match = ATX_HEADING.exec(line);
      if (match) headings.push({ start: offset, level: match[1]!.length, title: match[2]!.trim() });
    }
    offset += line.length + 1;
  }

  const sections: DocumentSection[] = [];
  const firstStart = headings[0]?.start ?? text.length;
  if (headings.length > 0 && text.slice(0, firstStart).trim()) {
    sections.push({ headingPath: [], level: 0, range: { start: 0, end: firstStart } });
  }
  const path: string[] = [];
  headings.forEach((heading, index) => {
    path.length = Math.min(path.length, heading.level - 1);
    while (path.length < heading.level - 1) path.push('');
    path.push(heading.title);
    sections.push({
      headingPath: path.filter(Boolean),
      level: heading.level,
      range: { start: heading.start, end: headings[index + 1]?.start ?? text.length },
    });
  });
  return sections;
}

export const markdownLoader: Loader = {
  id: 'markdown',
  label: 'Markdown yükleyici',
  description:
    'Satırları ve “#” ile başlayan başlıkları bulur; her bölümü başlık yoluyla birlikte kaydeder (ör. Bal teslimi › Kalite kontrolü).',
  implementation: 'real',
  params: [],
  sourceType: 'markdown',
  load: (source) => loaded(source, { sections: parseMarkdownSections(source.text) }),
};

export function parseCsvRows(text: string): TableRow[] {
  const [header, ...records] = parseCsv(text);
  if (!header) return [];
  return records.map((record, index) => ({
    rowNumber: index + 1,
    range: record.range,
    cells: Object.fromEntries(header.fields.map((name, column) => [name, record.fields[column] ?? ''])),
  }));
}

export const csvLoader: Loader = {
  id: 'csv',
  label: 'CSV yükleyici',
  description:
    'İlk satırı sütun adları olarak okur; her veri satırını hücreleri ve kaynaktaki konumuyla kaydeder. Tırnak içindeki virgülleri doğru ayırır.',
  implementation: 'real',
  params: [],
  sourceType: 'csv',
  load: (source) => loaded(source, { rows: parseCsvRows(source.text) }),
};

export function findLoader(loaders: Registry<Loader>, type: SourceType): Loader {
  const loader = loaders.list().find((candidate) => candidate.sourceType === type);
  if (!loader) throw new Error(`No loader registered for source type "${type}"`);
  return loader;
}
