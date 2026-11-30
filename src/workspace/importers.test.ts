import { describe, expect, it } from 'vitest';
import {
  ACCEPTED_EXTENSIONS,
  assemblePdfPages,
  decodeEntities,
  detectFormat,
  docxToMarkdown,
  htmlToMarkdown,
  importFile,
  isBinaryFormat,
  pdfPageText,
  readZipEntry,
  tidyLines,
  wordXmlToMarkdown,
} from './importers';

/** Builds a minimal ZIP archive (no CRCs: the reader does not check them). */
async function makeZip(entries: { name: string; text: string; deflate?: boolean }[]): Promise<Uint8Array> {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const raw = encoder.encode(entry.text);
    const data = entry.deflate
      ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())
      : raw;
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(8, entry.deflate ? 8 : 0, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, raw.length, true);
    local.setUint16(26, name.length, true);
    const header = new DataView(new ArrayBuffer(46));
    header.setUint32(0, 0x02014b50, true);
    header.setUint16(10, entry.deflate ? 8 : 0, true);
    header.setUint32(20, data.length, true);
    header.setUint32(24, raw.length, true);
    header.setUint16(28, name.length, true);
    header.setUint32(42, offset, true);
    parts.push(new Uint8Array(local.buffer), name, data);
    central.push(new Uint8Array(header.buffer), name);
    offset += 30 + name.length + data.length;
  }
  const centralSize = central.reduce((sum, part) => sum + part.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of all) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

const WORD_XML = `<?xml version="1.0" encoding="UTF-8"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>
<w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr><w:r><w:t>Kovan El Kitabı</w:t></w:r></w:p>
<w:p><w:pPr><w:pStyle w:val="Heading2"/></w:pPr><w:r><w:t>Bal &amp; nem</w:t></w:r></w:p>
<w:p><w:r><w:t xml:space="preserve">Bal nemi </w:t></w:r><w:r><w:t>%18 olmalı.</w:t></w:r></w:p>
<w:p/>
<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/></w:numPr></w:pPr><w:r><w:t>Etiketli kap</w:t></w:r></w:p>
<w:tbl><w:tr><w:tc><w:p><w:r><w:t>Kovan</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Kg</w:t></w:r></w:p></w:tc></w:tr>
<w:tr><w:tc><w:p><w:r><w:t>YK-01</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>8</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
<w:p><w:r><w:t>Son</w:t></w:r><w:r><w:tab/><w:t>satır</w:t></w:r></w:p>
</w:body></w:document>`;

describe('file formats', () => {
  it('detects formats from file extensions', () => {
    expect(detectFormat('notlar.TXT')).toBe('text');
    expect(detectFormat('a.markdown')).toBe('markdown');
    expect(detectFormat('sayfa.htm')).toBe('html');
    expect(detectFormat('Rapor.DOCX')).toBe('docx');
    expect(detectFormat('kitap.pdf')).toBe('pdf');
    expect(detectFormat('eski.doc')).toBeNull();
    expect(ACCEPTED_EXTENSIONS).toEqual(['.txt', '.md', '.markdown', '.csv', '.html', '.htm', '.docx', '.pdf']);
    expect(isBinaryFormat('pdf')).toBe(true);
    expect(isBinaryFormat('html')).toBe(false);
  });

  it('decodes character references and tidies whitespace', () => {
    expect(decodeEntities('Ar&#305; &amp; bal &#x15F;eker &uuml;nk &hellip;')).toBe('Arı & bal şeker &uuml;nk …');
    expect(tidyLines('  a   b \n\n\n\n c\t ')).toBe('a b\n\nc');
  });
});

describe('HTML', () => {
  it('keeps headings, paragraphs, lists and tables and drops scripts, styles and comments', () => {
    const html = `<!doctype html><html><head><title>Yok sayılır</title><style>p{}</style></head><body>
      <nav>Menü</nav><!-- yorum -->
      <h1>Arıcılık</h1><p>Bal <b>nemi</b>&nbsp;%18 olmalı.<br>Yeni satır.</p>
      <script>alert(1)</script>
      <h2>Liste</h2><ul><li>Bir</li><li>İki</li></ul>
      <table><tr><th>Kovan</th><th>Kg</th></tr><tr><td>YK-01</td><td>8</td></tr></table>
      <pre>  girintili
  kod</pre>
    </body></html>`;
    const markdown = htmlToMarkdown(html);
    expect(markdown).toContain('# Arıcılık');
    expect(markdown).toContain('Bal nemi %18 olmalı.\nYeni satır.');
    expect(markdown).toContain('## Liste\n\n- Bir\n- İki');
    expect(markdown).toContain('Kovan | Kg\nYK-01 | 8');
    expect(markdown).not.toMatch(/alert|yorum|p\{\}|Yok sayılır|Menü|doctype/);
    expect(markdown).toContain('girintili\nkod'); // line breaks inside <pre> survive
  });

  it('uses the page title as the first heading when the body has none', () => {
    expect(htmlToMarkdown('<title>Kooperatif &amp; Üyelik</title><p>Aidat yıllıktır.</p>')).toBe('# Kooperatif & Üyelik\n\nAidat yıllıktır.');
  });
});

describe('Word (.docx)', () => {
  it('converts styles, lists, tables and tabs to Markdown', () => {
    expect(wordXmlToMarkdown(WORD_XML)).toBe(
      ['# Kovan El Kitabı', '## Bal & nem', 'Bal nemi %18 olmalı.', '- Etiketli kap', 'Kovan | Kg\nYK-01 | 8', 'Son satır'].join('\n\n'),
    );
  });

  it('recognises Turkish Word heading style ids and outline levels', () => {
    const para = (props: string, text: string) => `<w:p><w:pPr>${props}</w:pPr><w:r><w:t>${text}</w:t></w:r></w:p>`;
    const xml = `<w:body>${para('<w:pStyle w:val="Balk1"/>', 'Bir')}${para('<w:pStyle w:val="KonuBal"/>', 'Konu')}${para('<w:outlineLvl w:val="2"/>', 'Üç')}</w:body>`;
    expect(wordXmlToMarkdown(xml)).toBe('# Bir\n\n# Konu\n\n### Üç');
  });

  it('reads word/document.xml from a stored or deflated ZIP archive', async () => {
    for (const deflate of [false, true]) {
      const zip = await makeZip([
        { name: '[Content_Types].xml', text: '<Types/>' },
        { name: 'word/document.xml', text: WORD_XML, deflate },
      ]);
      const markdown = await docxToMarkdown(zip);
      expect(markdown.startsWith('# Kovan El Kitabı')).toBe(true);
    }
    const zip = await makeZip([{ name: 'a.txt', text: 'x' }]);
    expect(await readZipEntry(zip, 'missing.xml')).toBeNull();
  });

  it('explains files that are not Word documents', async () => {
    const notZip = await importFile(new Blob(['merhaba']), 'docx');
    expect(notZip).toEqual({ ok: false, reason: 'Geçerli bir Word (.docx) belgesi değil. Eski .doc biçimi desteklenmez.' });
    const zipWithoutDocument = await importFile(new Blob([(await makeZip([{ name: 'a.txt', text: 'x' }])) as BlobPart]), 'docx');
    expect(zipWithoutDocument.ok).toBe(false);
  });
});

describe('PDF helpers', () => {
  it('joins text items into lines and pages into "Sayfa n" sections', () => {
    expect(pdfPageText([{ str: 'Ana arı', hasEOL: false }, { str: ' günde', hasEOL: true }, { str: '2000 yumurta' }])).toBe('Ana arı günde\n2000 yumurta');
    expect(assemblePdfPages(['Birinci sayfa', '  ', 'Üçüncü sayfa'])).toBe('# Sayfa 1\n\nBirinci sayfa\n\n# Sayfa 3\n\nÜçüncü sayfa');
    expect(assemblePdfPages(['', ' '])).toBe('');
  });
});

describe('importFile', () => {
  it('passes text formats through and converts HTML to Markdown', async () => {
    expect(await importFile(new Blob(['a,b\n1,2']), 'csv')).toEqual({ ok: true, raw: 'a,b\n1,2', type: 'csv' });
    expect(await importFile(new Blob(['<h2>Başlık</h2><p>Metin</p>']), 'html')).toEqual({ ok: true, raw: '## Başlık\n\nMetin', type: 'markdown' });
  });
});
