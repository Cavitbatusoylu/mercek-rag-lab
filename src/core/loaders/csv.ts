import type { CharRange } from '../types';

export interface CsvRecord {
  readonly fields: readonly string[];
  /** The record's text, without its line break. */
  readonly range: CharRange;
}

/**
 * RFC 4180 parser: comma separators, double-quoted fields, "" as an escaped
 * quote, and line breaks inside quoted fields. Blank lines are skipped.
 */
export function parseCsv(text: string): CsvRecord[] {
  const records: CsvRecord[] = [];
  let fields: string[] = [];
  let field = '';
  let quoted = false;
  let recordStart = 0;
  let i = 0;

  const endRecord = (lineEnd: number) => {
    fields.push(field);
    const end = text[lineEnd - 1] === '\r' ? lineEnd - 1 : lineEnd; // tolerate CRLF input
    const isBlank = fields.length === 1 && fields[0] === '' && !text.slice(recordStart, end).trim();
    if (!isBlank) records.push({ fields, range: { start: recordStart, end } });
    fields = [];
    field = '';
  };

  while (i < text.length) {
    const char = text[i]!;
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i += 2;
        continue;
      }
      if (char === '"') quoted = false;
      else field += char;
      i += 1;
      continue;
    }
    if (char === '"' && field === '') {
      quoted = true;
    } else if (char === ',') {
      fields.push(field);
      field = '';
    } else if (char === '\n') {
      endRecord(i);
      recordStart = i + 1;
    } else if (char !== '\r') {
      field += char;
    }
    i += 1;
  }
  if (quoted) throw new Error('CSV ends inside a quoted field');
  if (recordStart < text.length) endRecord(text.length);
  return records;
}
