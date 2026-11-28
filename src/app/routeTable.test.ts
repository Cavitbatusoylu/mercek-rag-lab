import { describe, expect, it } from 'vitest';
import { resolveRoute } from './routeTable';

const routes = [
  { path: '/learn', name: 'overview' },
  { path: '/design-system', name: 'design' },
] as const;

describe('resolveRoute', () => {
  it('matches exact paths, ignoring trailing slashes', () => {
    expect(resolveRoute('/learn', routes)).toEqual({ kind: 'page', route: routes[0] });
    expect(resolveRoute('/design-system/', routes)).toEqual({ kind: 'page', route: routes[1] });
  });

  it('does not treat a prefix as a match', () => {
    expect(resolveRoute('/learn/tokens', routes)).toEqual({ kind: 'not-found', path: '/learn/tokens' });
  });

  it('applies redirects before routes', () => {
    expect(resolveRoute('/', routes, { '/': '/learn' })).toEqual({ kind: 'redirect', to: '/learn' });
    expect(resolveRoute('', routes, { '/': '/learn/' })).toEqual({ kind: 'redirect', to: '/learn' });
  });

  it('reports unknown paths as not found', () => {
    expect(resolveRoute('/nope', routes)).toEqual({ kind: 'not-found', path: '/nope' });
  });
});
