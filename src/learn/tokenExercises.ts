import { getTokenizerModel, tokenizeWords } from '../lab/turkish';
import { REGISTRIES } from '../lab/runs';

/**
 * Answers to the tokenizer lesson's exercises, computed by running the
 * tokenizers rather than written by hand, so they cannot drift from what
 * the lesson's interactive example shows.
 */

export const LESSON_BPE_MERGES = 300;

const modelFor = (id: string) => getTokenizerModel(id, id === 'bpe' ? { merges: LESSON_BPE_MERGES } : {});

export function tokenCount(tokenizerId: string, word: string): number {
  return tokenizeWords(modelFor(tokenizerId), word).reduce((sum, w) => sum + w.tokens.length, 0);
}

export interface CountExercise {
  readonly word: string;
  readonly answer: number;
  /** Distinct, ascending; contains the answer. */
  readonly options: readonly number[];
}

/** "How many tokens does the character tokenizer split this word into?" */
export function characterCountExercise(word: string): CountExercise {
  const answer = tokenCount('character', word);
  const distractors = [tokenCount('word', word), tokenCount('bpe', word), answer - 3, answer + 4];
  const options = [...new Set([answer, ...distractors.filter((n) => n > 0)])].slice(0, 4).sort((a, b) => a - b);
  return { word, answer, options };
}

/** The tokenizer with the smallest vocabulary, measured on the sample corpus. */
export function smallestVocabulary(): { readonly id: string; readonly sizes: Readonly<Record<string, number>> } {
  const sizes: Record<string, number> = {};
  for (const tokenizer of REGISTRIES.tokenizers.list()) sizes[tokenizer.id] = modelFor(tokenizer.id).vocabularySize ?? Infinity;
  const [id] = Object.entries(sizes).sort((a, b) => a[1] - b[1])[0]!;
  return { id, sizes };
}

export type UnseenWordOutcome = 'one-unknown' | 'several-known' | 'one-known';

/** What the word-level tokenizer does with a form that never occurs in the sources. */
export function unseenWordOutcome(word: string): UnseenWordOutcome {
  const [result] = tokenizeWords(modelFor('word'), word);
  if (!result) throw new Error('Expected a word');
  if (result.tokens.length === 1) return result.unknown === 1 ? 'one-unknown' : 'one-known';
  return 'several-known';
}
