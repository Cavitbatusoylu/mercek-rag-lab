/**
 * Pure helpers for hash-based routing (GitHub Pages has no server rewrites).
 *
 * URL shape:  #/<path>?<query>
 * Example:    #/lab/compare?a=...&b=...
 *
 * The query part is where shareable experiment configurations will be
 * encoded, so it is preserved verbatim through URLSearchParams.
 */

export interface HashLocation {
  /** Normalised path, always starting with "/" and without a trailing slash. */
  readonly path: string;
  readonly query: URLSearchParams;
}

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export function normalizePath(rawPath: string): string {
  const segments = rawPath
    .trim()
    .split('/')
    .filter((segment) => segment.length > 0)
    .map(safeDecode);
  return `/${segments.join('/')}`;
}

export function parseHash(hash: string): HashLocation {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  const queryStart = raw.indexOf('?');
  const pathPart = queryStart === -1 ? raw : raw.slice(0, queryStart);
  const queryPart = queryStart === -1 ? '' : raw.slice(queryStart + 1);
  return { path: normalizePath(pathPart), query: new URLSearchParams(queryPart) };
}

export type QueryInit = URLSearchParams | Readonly<Record<string, string>>;

export function formatHash(path: string, query?: QueryInit): string {
  const encodedPath = normalizePath(path)
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  const params = query instanceof URLSearchParams ? query : new URLSearchParams(query ?? {});
  const search = params.toString();
  return `#${encodedPath || '/'}${search ? `?${search}` : ''}`;
}
