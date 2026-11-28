/**
 * Turkish-aware case and diacritic normalisation.
 *
 * Turkish has two distinct "i" letters: dotted İ/i and dotless I/ı. The
 * locale-independent String.prototype.toLowerCase() gets both wrong for
 * Turkish text:
 *   "I".toLowerCase() === "i"        (should be "ı")
 *   "İ".toLowerCase() === "i̇"        ("i" + U+0307 COMBINING DOT ABOVE, two code units)
 * so "TOPLANIR" never matches "toplanır" and "İlaçlama" never matches
 * "ilaçlama". `naive` reproduces that behaviour on purpose, for comparison.
 */

export type CasingMode = 'turkish' | 'naive' | 'none';

export function turkishLowerCase(text: string): string {
  return text.normalize('NFC').replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
}

export function naiveLowerCase(text: string): string {
  return text.toLowerCase();
}

export function applyCasing(text: string, mode: CasingMode): string {
  switch (mode) {
    case 'turkish':
      return turkishLowerCase(text);
    case 'naive':
      return naiveLowerCase(text);
    case 'none':
      return text;
  }
}

/**
 * Removes diacritics: ç→c, ğ→g, ı→i, ö→o, ş→s, ü→u, â→a, î→i, û→u (and
 * capitals). Any other combining mark is removed too, including the stray
 * U+0307 left behind by naive lower-casing.
 */
export function foldDiacritics(text: string): string {
  return text
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .normalize('NFC');
}
