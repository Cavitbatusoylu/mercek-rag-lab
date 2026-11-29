import { describe, expect, it } from 'vitest';
import changelog from '../../CHANGELOG.md?raw';
import pkg from '../../package.json';
import { APP_VERSION } from './version';

/**
 * The release workflow (.github/workflows/release.yml) refuses a tag that
 * does not match package.json or has no changelog entry; these tests catch
 * the same mistakes before a tag is pushed.
 */
describe('release metadata', () => {
  it('package.json version is plain semver', () => {
    expect(pkg.version).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('CHANGELOG.md has an entry for the current version, newest first', () => {
    const headings = [...changelog.matchAll(/^## (v\d+\.\d+\.\d+) \((\d{4}-\d{2}-\d{2})\)$/gm)];
    expect(headings.length).toBeGreaterThan(0);
    expect(headings[0]![1]).toBe(APP_VERSION);
  });

  it('the release notes section for the current version is not empty', () => {
    const start = changelog.indexOf(`## ${APP_VERSION} `);
    const rest = changelog.slice(start).split('\n').slice(1);
    const end = rest.findIndex((line) => line.startsWith('## '));
    const body = (end === -1 ? rest : rest.slice(0, end)).join('\n').trim();
    expect(body.length).toBeGreaterThan(0);
  });
});
