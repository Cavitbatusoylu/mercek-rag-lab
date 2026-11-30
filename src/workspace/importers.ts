import type { SourceType } from '../core/types';

/**
 * Turns files the pipeline cannot read directly (web pages, Word documents,
 * PDFs) into text it can: Markdown, so headings become sections the
 * structural chunker can use. Everything runs in the browser; nothing is
 * uploaded. HTML and Word are converted here without any library (Word
 * files are ZIP archives of XML); PDF text is extracted with Mozilla's
 * pdf.js, loaded only when a PDF is actually added.
 */

export type FileFormat = SourceType | 'html' | 'docx' | 'pdf';

export const FORMAT_LABEL: Record<FileFormat, string> = {
  text: 'Düz metin',
  markdown: 'Markdown',
  csv: 'CSV',
  html: 'Web sayfası (HTML)',
  docx: 'Word belgesi',
  pdf: 'PDF',
};

const EXTENSIONS: readonly (readonly [string, FileFormat])[] = [
  ['.txt', 'text'],
  ['.md', 'markdown'],
  ['.markdown', 'markdown'],
  ['.csv', 'csv'],
  ['.html', 'html'],
  ['.htm', 'html'],
  ['.docx', 'docx'],
  ['.pdf', 'pdf'],
];

export const ACCEPTED_EXTENSIONS: readonly string[] = EXTENSIONS.map(([extension]) => extension);

export function detectFormat(fileName: string): FileFormat | null {
  const lower = fileName.toLowerCase();
  return EXTENSIONS.find(([extension]) => lower.endsWith(extension))?.[1] ?? null;
}

/** Binary formats are read as bytes and may be larger; their extracted text still counts toward the text limits. */
export const isBinaryFormat = (format: FileFormat): boolean => format === 'docx' || format === 'pdf';

// ---------------------------------------------------------------------------
// Entities and whitespace
// ---------------------------------------------------------------------------

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', laquo: '«',
  raquo: '»', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', bull: '•', middot: '·', copy: '©', reg: '®', deg: '°',
  euro: '€', times: '×', shy: '', zwnj: '', zwj: '',
};

/** Decodes numeric and the common named character references. Unknown names are kept as written. */
export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (match, body: string) => {
    if (body[0] === '#') {
      const code = body[1] === 'x' || body[1] === 'X' ? Number.parseInt(body.slice(2), 16) : Number.parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}

/** Collapses runs of spaces inside lines, trims lines and keeps at most one blank line in a row. */
export function tidyLines(text: string): string {
  return text
    .split('\n')
    .map((line) => line.replace(/[ \t ]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// ---------------------------------------------------------------------------
// HTML
// ---------------------------------------------------------------------------

const BLOCK_TAGS = new Set([
  'p', 'div', 'section', 'article', 'main', 'header', 'footer', 'aside', 'nav', 'ul', 'ol', 'table', 'thead', 'tbody',
  'tfoot', 'tr', 'blockquote', 'pre', 'figure', 'figcaption', 'dl', 'dt', 'dd', 'form', 'fieldset', 'address', 'hr',
]);

/**
 * Converts an HTML page to Markdown-like text: headings become "#" lines,
 * list items "- " lines, table rows " | "-separated lines; scripts, styles,
 * navigation menus and comments are dropped; the page title becomes the
 * first heading when the body has none. A deliberately small converter,
 * not a full parser.
 */
export function htmlToMarkdown(html: string): string {
  let source = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<![^>]*>|<\?[^>]*>/g, '');
  const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(source)?.[1];
  const dropped = 'script|style|noscript|template|svg|canvas|iframe|object|head|title|nav';
  source = source
    .replace(new RegExp(`<(${dropped})\\b[\\s\\S]*?<\\/\\1\\s*>`, 'gi'), '')
    .replace(new RegExp(`<(${dropped})\\b[^>]*\\/?>`, 'gi'), '');

  let out = '';
  let inPre = 0;
  const tagPattern = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g;
  let last = 0;
  for (const match of source.matchAll(tagPattern)) {
    const text = source.slice(last, match.index);
    out += inPre > 0 ? text : text.replace(/\s+/g, ' ');
    last = match.index + match[0].length;
    const name = match[1]!.toLowerCase();
    const closing = match[0][1] === '/';
    const heading = /^h([1-6])$/.exec(name);
    if (heading) out += closing ? '\n\n' : `\n\n${'#'.repeat(Number(heading[1]))} `;
    else if (name === 'li') out += closing ? '' : '\n- ';
    else if (name === 'br') out += '\n';
    else if (name === 'td' || name === 'th') out += closing ? ' | ' : '';
    else if (name === 'pre') {
      inPre += closing ? -1 : 1;
      out += '\n\n';
    } else if (name === 'tr') out += closing ? '' : '\n';
    else if (BLOCK_TAGS.has(name)) out += '\n\n';
  }
  out += source.slice(last).replace(/\s+/g, ' ');

  const lines = decodeEntities(out)
    .split('\n')
    .map((line) => line.replace(/\s*\|\s*$/, '').replace(/^\s*\|\s*/, ''));
  let text = tidyLines(lines.join('\n'));
  // Empty headings ("# " with nothing after) carry no structure.
  text = text.replace(/^#{1,6}\s*$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
  if (title && !/^#\s/m.test(text)) {
    const cleanTitle = tidyLines(decodeEntities(title.replace(/<[^>]*>/g, '')));
    if (cleanTitle) text = `# ${cleanTitle}\n\n${text}`;
  }
  return text;
}

// ---------------------------------------------------------------------------
// ZIP (for .docx)
// ---------------------------------------------------------------------------

/** Reads one entry of a ZIP archive (stored or deflated). Returns null if it is missing. */
export async function readZipEntry(bytes: Uint8Array, wanted: string): Promise<Uint8Array | null> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65_535); i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) throw new Error('not-zip');
  const entries = view.getUint16(end + 10, true);
  let offset = view.getUint32(end + 16, true);
  const decoder = new TextDecoder();
  for (let n = 0; n < entries; n += 1) {
    if (offset + 46 > bytes.length || view.getUint32(offset, true) !== 0x02014b50) throw new Error('not-zip');
    const method = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLength));
    offset += 46 + nameLength + extraLength + commentLength;
    if (name !== wanted) continue;
    if (view.getUint32(localOffset, true) !== 0x04034b50) throw new Error('not-zip');
    const start = localOffset + 30 + view.getUint16(localOffset + 26, true) + view.getUint16(localOffset + 28, true);
    const data = bytes.subarray(start, start + compressedSize);
    if (method === 0) return data;
    if (method !== 8) throw new Error('unsupported-compression');
    const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  return null;
}

// ---------------------------------------------------------------------------
// Word (.docx)
// ---------------------------------------------------------------------------

/**
 * Heading level from a paragraph style id or its outline level. Word drops
 * non-ASCII letters from style ids, so Turkish "Başlık 1" is stored as
 * "Balk1" and "Konu Başlığı" as "KonuBal".
 */
function headingLevel(style: string | undefined, outlineLevel: string | undefined): number {
  if (style && /^(title|konubal|konubaşlığı|konubasligi)$/i.test(style)) return 1;
  const match = style ? /^(?:heading|başlık|baslik|balk)\s*([1-6])$/i.exec(style) : null;
  if (match) return Number(match[1]);
  const outline = outlineLevel === undefined ? Number.NaN : Number(outlineLevel);
  return outline >= 0 && outline <= 5 ? outline + 1 : 0;
}

function paragraphText(xml: string): string {
  let text = '';
  for (const match of xml.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:br\/>|<w:cr\/>/g)) {
    if (match[1] !== undefined) text += decodeEntities(match[1]);
    else text += match[0] === '<w:tab/>' ? '\t' : '\n';
  }
  return text;
}

function paragraphToMarkdown(xml: string): string {
  const text = paragraphText(xml).trim();
  if (!text) return '';
  const style = /<w:pStyle\s+w:val="([^"]+)"/.exec(xml)?.[1];
  const outline = /<w:outlineLvl\s+w:val="(\d+)"/.exec(xml)?.[1];
  const level = headingLevel(style, outline);
  if (level > 0) return `${'#'.repeat(level)} ${text.replace(/\s+/g, ' ')}`;
  if (/<w:numPr>/.test(xml)) return `- ${text}`;
  return text;
}

/** Converts the main XML part of a Word document (word/document.xml) to Markdown. */
export function wordXmlToMarkdown(xml: string): string {
  const body = /<w:body>([\s\S]*)<\/w:body>/.exec(xml)?.[1] ?? xml;
  const blocks: string[] = [];
  const pattern = /<w:tbl>([\s\S]*?)<\/w:tbl>|<w:p\b[^>]*\/>|<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g;
  for (const match of body.matchAll(pattern)) {
    if (match[1] !== undefined) {
      const rows = [...match[1].matchAll(/<w:tr\b[^>]*>([\s\S]*?)<\/w:tr>/g)].map((row) =>
        [...row[1]!.matchAll(/<w:tc\b[^>]*>([\s\S]*?)<\/w:tc>/g)]
          .map((cell) => paragraphText(cell[1]!).replace(/\s+/g, ' ').trim())
          .join(' | '),
      );
      blocks.push(rows.filter((row) => row.replace(/[\s|]/g, '')).join('\n'));
    } else if (match[2] !== undefined) {
      blocks.push(paragraphToMarkdown(match[0]));
    }
  }
  return tidyLines(blocks.filter(Boolean).join('\n\n'));
}

export async function docxToMarkdown(bytes: Uint8Array): Promise<string> {
  const entry = await readZipEntry(bytes, 'word/document.xml');
  if (!entry) throw new Error('not-docx');
  return wordXmlToMarkdown(new TextDecoder().decode(entry));
}

// ---------------------------------------------------------------------------
// PDF
// ---------------------------------------------------------------------------

export interface PdfTextItem {
  readonly str: string;
  readonly hasEOL?: boolean;
}

/** Joins the text items of one PDF page into lines. */
export function pdfPageText(items: readonly PdfTextItem[]): string {
  let text = '';
  for (const item of items) {
    text += item.str;
    if (item.hasEOL) text += '\n';
  }
  return tidyLines(text);
}

/** One "# Sayfa n" section per page that has text, so chunks know their page. */
export function assemblePdfPages(pages: readonly string[]): string {
  return pages
    .map((text, index) => (text.trim() ? `# Sayfa ${index + 1}\n\n${text.trim()}` : ''))
    .filter(Boolean)
    .join('\n\n');
}

export async function pdfToMarkdown(bytes: Uint8Array): Promise<string> {
  const [pdfjs, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: bytes });
  try {
    const document = await task.promise;
    const pages: string[] = [];
    for (let n = 1; n <= document.numPages; n += 1) {
      const page = await document.getPage(n);
      const content = await page.getTextContent();
      const items: PdfTextItem[] = [];
      for (const item of content.items) if ('str' in item) items.push({ str: item.str, hasEOL: item.hasEOL });
      pages.push(pdfPageText(items));
    }
    return assemblePdfPages(pages);
  } finally {
    await task.destroy();
  }
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

export type ImportResult =
  | { readonly ok: true; readonly raw: string; readonly type: SourceType }
  | { readonly ok: false; readonly reason: string };

/** Reads a file of any accepted format into text plus the type the pipeline should load it as. */
export async function importFile(file: Blob, format: FileFormat): Promise<ImportResult> {
  try {
    switch (format) {
      case 'text':
      case 'markdown':
      case 'csv':
        return { ok: true, raw: await file.text(), type: format };
      case 'html':
        return { ok: true, raw: htmlToMarkdown(await file.text()), type: 'markdown' };
      case 'docx':
        return { ok: true, raw: await docxToMarkdown(new Uint8Array(await file.arrayBuffer())), type: 'markdown' };
      case 'pdf': {
        const raw = await pdfToMarkdown(new Uint8Array(await file.arrayBuffer()));
        return raw.trim()
          ? { ok: true, raw, type: 'markdown' }
          : { ok: false, reason: 'PDF’de seçilebilir metin bulunamadı (taranmış bir görüntü olabilir; metin tanıma yapılmaz).' };
      }
    }
  } catch (error) {
    const code = error instanceof Error ? error.message : '';
    if (format === 'docx') {
      return { ok: false, reason: code === 'not-docx' || code === 'not-zip' ? 'Geçerli bir Word (.docx) belgesi değil. Eski .doc biçimi desteklenmez.' : 'Word belgesi okunamadı.' };
    }
    if (format === 'pdf') {
      return { ok: false, reason: /password/i.test(code) ? 'PDF parola korumalı; açılamadı.' : 'PDF okunamadı.' };
    }
    return { ok: false, reason: 'Dosya okunamadı.' };
  }
}
