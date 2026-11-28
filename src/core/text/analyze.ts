import { applyCasing, foldDiacritics, type CasingMode } from './normalize';
import { stemTurkish } from './stem';
import { findWords } from './words';

export interface AnalyzerOptions {
  readonly casing: CasingMode;
  readonly foldDiacritics: boolean;
  readonly stemming: boolean;
}

/** A search term and the exact span of the input it came from. */
export interface Term {
  readonly term: string;
  readonly surface: string;
  readonly start: number;
  readonly end: number;
}

/**
 * Text → search terms, in this order:
 *   1. split into words (punctuation dropped)
 *   2. lower-case according to `casing`
 *   3. strip suffixes, if `stemming` (needs Turkish letters, so before folding)
 *   4. fold diacritics, if `foldDiacritics`
 * Offsets always refer to the original input, whatever the normalisation.
 */
export function analyze(text: string, options: AnalyzerOptions): Term[] {
  return findWords(text).map((word) => {
    let term = applyCasing(word.text, options.casing);
    if (options.stemming) term = stemTurkish(term);
    if (options.foldDiacritics) term = foldDiacritics(term);
    return { term, surface: word.text, start: word.start, end: word.end };
  });
}
