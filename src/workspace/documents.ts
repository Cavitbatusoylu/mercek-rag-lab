import type { SourceDocument, SourceType } from '../core/types';
import { canonicalizeSourceText } from '../data/text';

/**
 * Documents a visitor adds to the project workspace: uploaded files or
 * pasted text. They never leave the browser; see ./store.ts for storage.
 */

export interface WorkspaceDocument {
  readonly id: string;
  readonly title: string;
  readonly type: SourceType;
  readonly fileName: string;
  /** Canonical text (see src/data/text.ts); every offset points into it. */
  readonly text: string;
  /** ISO date (YYYY-MM-DD) the document was added. */
  readonly addedOn: string;
  /** What canonicalisation changed in the original input, shown in the loading stage. */
  readonly normalisation: Normalisation;
}

export interface Normalisation {
  readonly removedBom: boolean;
  /** Number of CRLF or lone CR line endings turned into LF. */
  readonly lineEndingsFixed: number;
  /** Whether Unicode NFC normalisation changed the text. */
  readonly nfcChanged: boolean;
}

export const LIMITS = {
  /** Per text file (TXT, Markdown, CSV, HTML), in bytes as reported by the browser. */
  maxFileBytes: 1_000_000,
  /** Per Word or PDF file; only the extracted text is kept and counts toward maxTotalChars. */
  maxBinaryBytes: 15_000_000,
  maxDocuments: 20,
  /** All documents together, in characters of canonical text. */
  maxTotalChars: 2_000_000,
} as const;

export { ACCEPTED_EXTENSIONS } from './importers';

export const TYPE_LABEL: Record<SourceType, string> = { text: 'Düz metin', markdown: 'Markdown', csv: 'CSV' };

export function detectType(fileName: string): SourceType | null {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.txt')) return 'text';
  if (lower.endsWith('.md') || lower.endsWith('.markdown')) return 'markdown';
  if (lower.endsWith('.csv')) return 'csv';
  return null;
}

export function analyseNormalisation(raw: string): Normalisation {
  const removedBom = raw.startsWith('﻿');
  const lineEndingsFixed = (raw.match(/\r\n?/g) ?? []).length;
  const withoutBom = removedBom ? raw.slice(1) : raw;
  const lf = withoutBom.replace(/\r\n?/g, '\n');
  return { removedBom, lineEndingsFixed, nfcChanged: lf.normalize('NFC') !== lf };
}

function slugify(value: string): string {
  const slug = value
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return slug || 'belge';
}

/** A kebab-case id that no existing document uses. */
export function uniqueId(base: string, taken: ReadonlySet<string>): string {
  const slug = slugify(base);
  if (!taken.has(slug)) return slug;
  for (let n = 2; ; n += 1) {
    const candidate = `${slug}-${n}`;
    if (!taken.has(candidate)) return candidate;
  }
}

export function titleFromFileName(fileName: string): string {
  const withoutExtension = fileName.replace(/\.[^.]+$/, '');
  const spaced = withoutExtension.replace(/[-_]+/g, ' ').trim();
  return spaced ? spaced.charAt(0).toLocaleUpperCase('tr') + spaced.slice(1) : fileName;
}

/** Title for typed text without one: its first non-empty line (Markdown # removed), shortened. */
export function titleFromText(text: string): string {
  const line = text.split(/\r?\n/).find((candidate) => candidate.trim())?.trim().replace(/^#+\s*/, '') ?? '';
  if (!line) return 'Yazılan metin';
  return line.length > 48 ? `${line.slice(0, 47).trimEnd()}…` : line;
}

export function todayIso(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export interface NewDocumentInput {
  readonly raw: string;
  readonly type: SourceType;
  readonly title?: string;
  readonly fileName?: string;
}

export type AddResult =
  | { readonly ok: true; readonly document: WorkspaceDocument }
  | { readonly ok: false; readonly reason: string };

/** Validates and canonicalises one new document against the current set. */
export function createDocument(
  input: NewDocumentInput,
  existing: readonly WorkspaceDocument[],
  now: Date = new Date(),
): AddResult {
  if (existing.length >= LIMITS.maxDocuments) {
    return { ok: false, reason: `En fazla ${LIMITS.maxDocuments} belge eklenebilir.` };
  }
  const text = canonicalizeSourceText(input.raw);
  if (!text.trim()) return { ok: false, reason: 'Belge boş.' };
  if (text.includes('\u0000')) return { ok: false, reason: 'Bu bir metin dosyası gibi görünmüyor (ikili veri içeriyor).' };
  const total = existing.reduce((sum, document) => sum + document.text.length, 0) + text.length;
  if (total > LIMITS.maxTotalChars) {
    return { ok: false, reason: 'Belgelerin toplam boyutu sınırı aşıyor (2 milyon karakter).' };
  }
  const fileName = input.fileName?.trim() || `${slugify(input.title ?? 'metin')}${input.type === 'markdown' ? '.md' : input.type === 'csv' ? '.csv' : '.txt'}`;
  const title = input.title?.trim() || titleFromFileName(fileName);
  const id = uniqueId(title, new Set(existing.map((document) => document.id)));
  return {
    ok: true,
    document: {
      id,
      title,
      type: input.type,
      fileName,
      text,
      addedOn: todayIso(now),
      normalisation: analyseNormalisation(input.raw),
    },
  };
}

/** The shape the pipeline expects. */
export function toSource(document: WorkspaceDocument): SourceDocument {
  return {
    id: document.id,
    title: document.title,
    type: document.type,
    fileName: document.fileName,
    date: document.addedOn,
    tags: [],
    description: `${TYPE_LABEL[document.type]} belgesi, ${document.addedOn} tarihinde eklendi.`,
    text: document.text,
  };
}

const SOURCE_TYPES: readonly SourceType[] = ['text', 'markdown', 'csv'];

/** Reads stored documents defensively: anything malformed is dropped, not trusted. */
export function parseStoredDocuments(json: unknown): WorkspaceDocument[] {
  if (!Array.isArray(json)) return [];
  const seen = new Set<string>();
  const documents: WorkspaceDocument[] = [];
  for (const entry of json) {
    if (typeof entry !== 'object' || entry === null) continue;
    const e = entry as Record<string, unknown>;
    const { id, title, type, fileName, text, addedOn, normalisation } = e;
    if (typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id) || seen.has(id)) continue;
    if (typeof title !== 'string' || typeof fileName !== 'string' || typeof text !== 'string') continue;
    if (!SOURCE_TYPES.includes(type as SourceType)) continue;
    if (typeof addedOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(addedOn)) continue;
    const n = (typeof normalisation === 'object' && normalisation !== null ? normalisation : {}) as Record<string, unknown>;
    seen.add(id);
    documents.push({
      id,
      title,
      type: type as SourceType,
      fileName,
      text: canonicalizeSourceText(text),
      addedOn,
      normalisation: {
        removedBom: n.removedBom === true,
        lineEndingsFixed: typeof n.lineEndingsFixed === 'number' ? n.lineEndingsFixed : 0,
        nfcChanged: n.nfcChanged === true,
      },
    });
    if (documents.length >= LIMITS.maxDocuments) break;
  }
  return documents;
}
