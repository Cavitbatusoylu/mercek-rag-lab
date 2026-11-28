import { findWords, segment } from '../text/words';

/**
 * Byte-pair encoding (Sennrich et al., 2016), on characters rather than
 * bytes, trained on whole words: merges never cross a word boundary.
 *
 * Determinism: among pairs with the same count, the one whose symbols sort
 * first (by code unit) is merged, so the same corpus and merge count always
 * give the same vocabulary.
 */

export interface BpeModel {
  /** Every character seen in the corpus (sorted). */
  readonly alphabet: readonly string[];
  /** Learned merges in the order they were learned. */
  readonly merges: readonly (readonly [string, string])[];
  /** Merge priority by pair key; lower is applied first. */
  readonly ranks: ReadonlyMap<string, number>;
}

const SEP = '\u0000';
const pairKey = (a: string, b: string) => `${a}${SEP}${b}`;

/** Pairs that occur fewer times than this are not merged. */
export const MIN_PAIR_COUNT = 2;

function mergePair(symbols: readonly string[], a: string, b: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < symbols.length; i += 1) {
    if (symbols[i] === a && symbols[i + 1] === b) {
      out.push(a + b);
      i += 1;
    } else {
      out.push(symbols[i]!);
    }
  }
  return out;
}

export function trainBpe(corpus: readonly string[], maxMerges: number): BpeModel {
  const frequencies = new Map<string, number>();
  const alphabet = new Set<string>();
  for (const text of corpus) {
    for (const span of segment(text)) for (const char of span.text) alphabet.add(char);
    for (const word of findWords(text)) frequencies.set(word.text, (frequencies.get(word.text) ?? 0) + 1);
  }
  const words = [...frequencies].map(([word, count]) => ({ symbols: Array.from(word), count }));
  const merges: [string, string][] = [];

  for (let step = 0; step < maxMerges; step += 1) {
    const counts = new Map<string, number>();
    for (const { symbols, count } of words) {
      for (let i = 0; i + 1 < symbols.length; i += 1) {
        const key = pairKey(symbols[i]!, symbols[i + 1]!);
        counts.set(key, (counts.get(key) ?? 0) + count);
      }
    }
    let bestKey: string | null = null;
    let bestCount = 0;
    for (const [key, count] of counts) {
      if (count > bestCount || (count === bestCount && bestKey !== null && key < bestKey)) {
        bestKey = key;
        bestCount = count;
      }
    }
    if (bestKey === null || bestCount < MIN_PAIR_COUNT) break;
    const [a, b] = bestKey.split(SEP) as [string, string];
    merges.push([a, b]);
    for (const word of words) word.symbols = mergePair(word.symbols, a, b);
  }

  return {
    alphabet: [...alphabet].sort(),
    merges,
    ranks: new Map(merges.map(([a, b], rank) => [pairKey(a, b), rank])),
  };
}

/** Applies learned merges to one word, lowest rank first, as in training. */
export function encodeWord(word: string, ranks: ReadonlyMap<string, number>): string[] {
  let symbols = Array.from(word);
  for (;;) {
    let best: { rank: number; a: string; b: string } | null = null;
    for (let i = 0; i + 1 < symbols.length; i += 1) {
      const rank = ranks.get(pairKey(symbols[i]!, symbols[i + 1]!));
      if (rank !== undefined && (best === null || rank < best.rank)) {
        best = { rank, a: symbols[i]!, b: symbols[i + 1]! };
      }
    }
    if (!best) return symbols;
    symbols = mergePair(symbols, best.a, best.b);
  }
}
