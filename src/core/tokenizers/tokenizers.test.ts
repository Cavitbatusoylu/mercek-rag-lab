import { describe, expect, it } from 'vitest';
import { SOURCES } from '../../data/sources';
import { findWords } from '../text/words';
import { encodeWord, trainBpe } from './bpe';
import { bpeTokenizer, characterTokenizer, fertility, wordTokenizer } from './tokenizers';

const CORPUS = SOURCES.map((source) => source.text);
const texts = (tokens: { text: string }[]) => tokens.map((token) => token.text);

describe('trainBpe (hand-checked examples)', () => {
  it('merges the most frequent pair and stops below two occurrences', () => {
    // "aa" ×2, "ab" ×1 → pairs: (a,a) 2, (a,b) 1 → merge "aa", then nothing occurs twice.
    expect(trainBpe(['aa aa ab'], 10).merges).toEqual([['a', 'a']]);
  });

  it('builds merges on top of earlier merges', () => {
    // "abc" ×2, "abd" ×1 → (a,b) 3 → merge "ab"; then (ab,c) 2 → merge "abc".
    const model = trainBpe(['abc abc abd'], 10);
    expect(model.merges).toEqual([['a', 'b'], ['ab', 'c']]);
    expect(encodeWord('abcd', model.ranks)).toEqual(['abc', 'd']);
    expect(encodeWord('abd', model.ranks)).toEqual(['ab', 'd']);
  });

  it('breaks ties deterministically by symbol order', () => {
    // (a,b) and (c,d) both occur twice → "ab" first.
    expect(trainBpe(['cd ab cd ab'], 10).merges).toEqual([['a', 'b'], ['c', 'd']]);
  });

  it('respects the merge budget and is reproducible', () => {
    expect(trainBpe(CORPUS, 0).merges).toEqual([]);
    expect(trainBpe(CORPUS, 25).merges).toHaveLength(25);
    expect(trainBpe(CORPUS, 50)).toEqual(trainBpe(CORPUS, 50));
  });
});

describe('word tokenizer', () => {
  const model = wordTokenizer.prepare(CORPUS, {});

  it('splits words and punctuation, keeping exact ranges', () => {
    const text = 'Arılar, kovanda.';
    const tokens = model.tokenize(text);
    expect(texts(tokens)).toEqual(['Arılar', ',', 'kovanda', '.']);
    for (const token of tokens) expect(text.slice(token.range.start, token.range.end)).toBe(token.text);
  });

  it('marks word forms that never occur in the corpus as out of vocabulary', () => {
    const [known, unknown] = model.tokenize('kovan kovancıklarımızdan');
    expect(known!.id).toBeTypeOf('number');
    expect(unknown!.id).toBeUndefined();
  });
});

describe('character tokenizer', () => {
  it('emits every non-space character with its range', () => {
    const model = characterTokenizer.prepare(CORPUS, {});
    const tokens = model.tokenize('arı bal');
    expect(texts(tokens)).toEqual(['a', 'r', 'ı', 'b', 'a', 'l']);
    expect(tokens[3]!.range).toEqual({ start: 4, end: 5 });
    expect(model.vocabularySize).toBeLessThan(100);
  });
});

describe('BPE tokenizer', () => {
  it('pieces of each word concatenate back to the word, with exact ranges', () => {
    const model = bpeTokenizer.prepare(CORPUS, { merges: 300 });
    const text = SOURCES[0]!.text;
    const tokens = model.tokenize(text);
    for (const token of tokens) expect(text.slice(token.range.start, token.range.end)).toBe(token.text);
    for (const word of findWords(text).slice(0, 50)) {
      const pieces = tokens.filter((t) => t.range.start >= word.start && t.range.end <= word.end);
      expect(pieces.map((t) => t.text).join('')).toBe(word.text);
    }
  });

  it('learns frequent Turkish pieces as single tokens', () => {
    const model = bpeTokenizer.prepare(CORPUS, { merges: 300 });
    expect(texts(model.tokenize('kovan'))).toEqual(['kovan']);
  });

  it('more merges → bigger vocabulary and fewer tokens per word', () => {
    const sample = SOURCES.map((s) => s.text).join('\n');
    const results = [0, 50, 300, 1000].map((merges) => {
      const model = bpeTokenizer.prepare(CORPUS, { merges });
      return { vocabulary: model.vocabularySize!, fertility: fertility(model, sample).tokensPerWord! };
    });
    for (let i = 1; i < results.length; i += 1) {
      expect(results[i]!.vocabulary).toBeGreaterThanOrEqual(results[i - 1]!.vocabulary);
      expect(results[i]!.fertility).toBeLessThanOrEqual(results[i - 1]!.fertility);
    }
    expect(results[0]!.fertility).toBeGreaterThan(results.at(-1)!.fertility);
  });
});

describe('fertility (tokens per word)', () => {
  it('is exactly 1 for the word tokenizer and the mean word length for characters', () => {
    const text = 'Bal, nektar.';
    expect(fertility(wordTokenizer.prepare(CORPUS, {}), text)).toEqual({ words: 2, tokens: 2, tokensPerWord: 1 });
    expect(fertility(characterTokenizer.prepare(CORPUS, {}), text)).toEqual({ words: 2, tokens: 9, tokensPerWord: 4.5 });
  });

  it('is null for text without words', () => {
    expect(fertility(wordTokenizer.prepare(CORPUS, {}), ' ... ').tokensPerWord).toBeNull();
  });
});
