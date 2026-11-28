import { normalizePath } from '../lib/router/hash';

/** Minimal shape the resolver needs; pages add their own fields. */
export interface RouteLike {
  readonly path: string;
}

export type RouteResolution<R extends RouteLike> =
  | { readonly kind: 'page'; readonly route: R }
  | { readonly kind: 'redirect'; readonly to: string }
  | { readonly kind: 'not-found'; readonly path: string };

/**
 * Exact-match resolution. Redirects are checked first so a path can be
 * temporarily forwarded (e.g. "/" until the landing page exists).
 */
export function resolveRoute<R extends RouteLike>(
  rawPath: string,
  routes: readonly R[],
  redirects: Readonly<Record<string, string>> = {},
): RouteResolution<R> {
  const path = normalizePath(rawPath);
  const redirectTarget = redirects[path];
  if (redirectTarget !== undefined) {
    return { kind: 'redirect', to: normalizePath(redirectTarget) };
  }
  const route = routes.find((candidate) => normalizePath(candidate.path) === path);
  return route ? { kind: 'page', route } : { kind: 'not-found', path };
}
