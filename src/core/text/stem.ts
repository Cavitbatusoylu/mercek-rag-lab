import { foldDiacritics } from './normalize';

/**
 * Light Turkish suffix stripping.
 *
 * HEURISTIC, NOT A FULL MORPHOLOGICAL ANALYSIS. It removes common
 * inflectional endings (plural, case, possessive, copula, "-ki") from the end
 * of a lower-cased word, at most three times, and never leaves fewer than
 * three letters. It knows nothing about word meaning, derivational suffixes
 * (-lık, -sız ...), consonant softening (kitap/kitabı) or vowel dropping
 * (burun/burnu), so it both over-strips ("kolonide" → "kolon") and
 * under-strips. What matters for retrieval is that the query and the
 * documents are stripped the same way.
 *
 * Apostrophe suffixes on proper nouns and numbers are cut first:
 * "tl'dir" → "tl", "18'in" → "18".
 */

export const STEMMER_DISCLAIMER = 'Heuristik ek kırpma; tam morfolojik analiz değildir.';

const MIN_STEM_LENGTH = 3;
const MAX_PASSES = 3;

const SUFFIXES_TR = [
  // plural + possessive
  'larımız', 'lerimiz', 'larınız', 'leriniz', 'ları', 'leri',
  // plural
  'lar', 'ler',
  // possessive (1st/2nd person plural, 3rd person after a vowel)
  'ımız', 'imiz', 'umuz', 'ümüz', 'ınız', 'iniz', 'unuz', 'ünüz',
  'sı', 'si', 'su', 'sü',
  // ablative, locative (the "n"-buffered forms after a possessive, as in
  // "kovanında", are left out on purpose: as longest matches they cut into
  // stems like "kovan"; "-da" and "-ın" are stripped in two passes instead)
  'dan', 'den', 'tan', 'ten',
  'da', 'de', 'ta', 'te',
  // genitive
  'nın', 'nin', 'nun', 'nün', 'ın', 'in', 'un', 'ün',
  // instrumental
  'yla', 'yle', 'la', 'le',
  // dative, accusative with buffer consonants
  'ya', 'ye', 'yı', 'yi', 'yu', 'yü',
  // copula
  'dır', 'dir', 'dur', 'dür', 'tır', 'tir', 'tur', 'tür',
  // relative
  'ki',
  // single vowels: accusative, 3rd person possessive, dative
  'ı', 'i', 'u', 'ü', 'a', 'e',
];

/** Turkish endings plus their diacritic-free spellings ("ları" → "lari"), longest first. */
const SUFFIXES: readonly string[] = [...new Set([...SUFFIXES_TR, ...SUFFIXES_TR.map(foldDiacritics)])].sort(
  (a, b) => b.length - a.length,
);

const APOSTROPHE = /['’]/;

export function stemTurkish(word: string): string {
  let stem = word;
  const apostrophe = stem.search(APOSTROPHE);
  if (apostrophe > 0) stem = stem.slice(0, apostrophe);

  for (let pass = 0; pass < MAX_PASSES; pass += 1) {
    const suffix = SUFFIXES.find(
      (candidate) => stem.endsWith(candidate) && stem.length - candidate.length >= MIN_STEM_LENGTH,
    );
    if (!suffix) break;
    stem = stem.slice(0, -suffix.length);
  }
  return stem;
}
