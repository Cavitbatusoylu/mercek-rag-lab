import type { SourceDocument, SourceType } from '../core/types';
import catalogJson from './sources/sources.json';
import { canonicalizeSourceText } from './text';

const SOURCE_TYPES: readonly SourceType[] = ['text', 'markdown', 'csv'];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Catalog entry as stored in sources.json (everything except the text). */
export type SourceMeta = Omit<SourceDocument, 'text'>;

function fail(index: number, message: string): never {
  throw new Error(`sources.json entry ${index}: ${message}`);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

/** Validates the catalog shape instead of trusting the JSON blindly. */
export function parseSourceCatalog(json: unknown): SourceMeta[] {
  if (!Array.isArray(json)) throw new Error('sources.json must be an array');
  const seen = new Set<string>();
  return json.map((entry: unknown, index) => {
    if (typeof entry !== 'object' || entry === null) fail(index, 'not an object');
    const e = entry as Record<string, unknown>;
    const { id, title, type, fileName, date, tags, description } = e;
    if (!isString(id) || !/^[a-z0-9-]+$/.test(id)) fail(index, 'id must be lowercase kebab-case');
    if (seen.has(id)) fail(index, `duplicate id "${id}"`);
    seen.add(id);
    if (!isString(title) || !title.trim()) fail(index, 'title is required');
    if (!SOURCE_TYPES.includes(type as SourceType)) fail(index, `unknown type "${String(type)}"`);
    if (!isString(fileName) || !fileName) fail(index, 'fileName is required');
    if (!isString(date) || !ISO_DATE.test(date) || Number.isNaN(Date.parse(date))) {
      fail(index, 'date must be a valid YYYY-MM-DD date');
    }
    if (!Array.isArray(tags) || !tags.every(isString)) fail(index, 'tags must be strings');
    if (!isString(description) || !description.trim()) fail(index, 'description is required');
    return { id, title, type: type as SourceType, fileName, date, tags, description };
  });
}

/** Attaches the canonical text of each file to its catalog entry. */
export function buildSources(
  catalog: readonly SourceMeta[],
  filesByName: Readonly<Record<string, string>>,
): SourceDocument[] {
  return catalog.map((meta) => {
    const raw = filesByName[meta.fileName];
    if (raw === undefined) throw new Error(`Source file "${meta.fileName}" is missing`);
    return { ...meta, text: canonicalizeSourceText(raw) };
  });
}

// Bundled with the app (offline): every text file next to sources.json.
const rawFiles = import.meta.glob<string>('./sources/*.{txt,md,csv}', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** Raw file contents keyed by file name (e.g. "kovan-denetimleri.csv"). */
export const SOURCE_FILES: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(rawFiles).map(([path, content]) => [path.slice(path.lastIndexOf('/') + 1), content]),
);

export const SOURCES: readonly SourceDocument[] = buildSources(
  parseSourceCatalog(catalogJson),
  SOURCE_FILES,
);

export function getSource(id: string): SourceDocument | undefined {
  return SOURCES.find((source) => source.id === id);
}
