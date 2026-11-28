import { describe, expect, it } from 'vitest';
import { formatHash, normalizePath, parseHash } from './hash';

describe('normalizePath', () => {
  it.each([
    ['', '/'],
    ['/', '/'],
    ['learn', '/learn'],
    ['/learn/', '/learn'],
    ['//lab///compare//', '/lab/compare'],
    ['  /learn  ', '/learn'],
  ])('normalises %j to %j', (input, expected) => {
    expect(normalizePath(input)).toBe(expected);
  });

  it('decodes percent-encoded segments and tolerates malformed escapes', () => {
    expect(normalizePath('/%C3%B6rnek')).toBe('/örnek');
    expect(normalizePath('/bad%E0%A4%A')).toBe('/bad%E0%A4%A');
  });
});

describe('parseHash', () => {
  it('treats an empty or bare hash as the root path', () => {
    expect(parseHash('').path).toBe('/');
    expect(parseHash('#').path).toBe('/');
    expect(parseHash('#/').path).toBe('/');
  });

  it('separates path and query', () => {
    const location = parseHash('#/lab/compare?a=bm25&k=5');
    expect(location.path).toBe('/lab/compare');
    expect(location.query.get('a')).toBe('bm25');
    expect(location.query.get('k')).toBe('5');
  });

  it('keeps everything after the first "?" as the query', () => {
    const location = parseHash('#/x?q=a?b');
    expect(location.path).toBe('/x');
    expect(location.query.get('q')).toBe('a?b');
  });

  it('accepts input without the leading "#"', () => {
    expect(parseHash('/learn').path).toBe('/learn');
  });
});

describe('formatHash', () => {
  it('formats the root path', () => {
    expect(formatHash('/')).toBe('#/');
    expect(formatHash('')).toBe('#/');
  });

  it('formats a path with a query from a record or URLSearchParams', () => {
    expect(formatHash('lab/compare/', { k: '5' })).toBe('#/lab/compare?k=5');
    expect(formatHash('/lab', new URLSearchParams([['c', 'x y']]))).toBe('#/lab?c=x+y');
  });

  it('omits an empty query', () => {
    expect(formatHash('/learn', {})).toBe('#/learn');
  });

  it('round-trips through parseHash, including Turkish characters', () => {
    const query = new URLSearchParams({ soru: 'İ/ı nasıl küçültülür?', k: '10' });
    const parsed = parseHash(formatHash('/lab/türkçe', query));
    expect(parsed.path).toBe('/lab/türkçe');
    expect(parsed.query.get('soru')).toBe('İ/ı nasıl küçültülür?');
    expect(parsed.query.get('k')).toBe('10');
  });
});
