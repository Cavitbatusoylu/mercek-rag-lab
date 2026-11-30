import { describe, expect, it } from 'vitest';

/**
 * Every element that scrolls or clips its content must also be positioned
 * (relative, absolute, fixed or sticky).
 *
 * Visually hidden text (`sr-only`) is `position: absolute`. Inside a scroll
 * box without a positioned ancestor, its containing block is the page, not
 * the box: the hidden element escapes the box, lengthens the document, and
 * the app shell (one screen tall) gets a second, outer scrollbar with empty
 * space under it.
 */

const sources = import.meta.glob<string>('../**/*.tsx', { query: '?raw', import: 'default', eager: true });

const SCROLLS_OR_CLIPS = /\boverflow(?:-[xy])?-(?:auto|scroll|hidden|clip)\b/;
const POSITIONED = /\b(?:relative|absolute|fixed|sticky)\b/;

describe('scroll and clip containers', () => {
  it('scans the UI sources', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(20);
  });

  it('are positioned, so hidden absolute children cannot escape them', () => {
    const offenders: string[] = [];
    for (const [file, text] of Object.entries(sources)) {
      text.split('\n').forEach((line, index) => {
        if (SCROLLS_OR_CLIPS.test(line) && !POSITIONED.test(line)) offenders.push(`${file}:${index + 1}`);
      });
    }
    expect(offenders).toEqual([]);
  });
});
