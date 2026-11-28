/**
 * Word segmentation shared by the analyzer and the tokenizers.
 *
 * A word is either
 *   - a run of letters, optionally followed by apostrophe suffixes
 *     ("TL'dir", "Boyu'ndaki", "Kooperatifi'nin"), or
 *   - a number with optional "." groups and an optional apostrophe suffix
 *     ("16", "1.500", "0.9", "18'in").
 * Everything else that is not whitespace is punctuation (one character per
 * mark). Hyphens split words: "YK-08" is "YK", "-", "08".
 *
 * Only "." joins digits, because "," separates fields in the CSV source;
 * as a result "3,1" (Turkish decimal comma) becomes two numbers.
 */

export interface TextSpan {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export interface SegmentSpan extends TextSpan {
  readonly kind: 'word' | 'punctuation';
}

const LETTER_WORD = String.raw`[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*`;
const NUMBER_WORD = String.raw`\p{N}+(?:\.\p{N}+)*(?:['’][\p{L}\p{M}]+)?`;
const PUNCTUATION = String.raw`[^\s\p{L}\p{M}\p{N}]`;

const WORD_RE = new RegExp(`${LETTER_WORD}|${NUMBER_WORD}`, 'gu');
const SEGMENT_RE = new RegExp(`(${LETTER_WORD}|${NUMBER_WORD})|${PUNCTUATION}`, 'gu');

export function findWords(text: string): TextSpan[] {
  return Array.from(text.matchAll(WORD_RE), (match) => ({
    text: match[0],
    start: match.index,
    end: match.index + match[0].length,
  }));
}

/** Words and punctuation marks, in order; whitespace is skipped. */
export function segment(text: string): SegmentSpan[] {
  return Array.from(text.matchAll(SEGMENT_RE), (match) => ({
    text: match[0],
    start: match.index,
    end: match.index + match[0].length,
    kind: match[1] === undefined ? 'punctuation' : 'word',
  }));
}
