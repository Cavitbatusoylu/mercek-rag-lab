import { describe, expect, it } from 'vitest';
import { SOURCES } from '../data/sources';
import { characterCountExercise, smallestVocabulary, tokenCount, unseenWordOutcome } from './tokenExercises';

describe('tokenizer lesson exercises', () => {
  it('counts characters for the character tokenizer and offers distinct options', () => {
    const exercise = characterCountExercise('kovanlarımızdaki');
    expect(exercise.answer).toBe('kovanlarımızdaki'.length);
    expect(exercise.options).toContain(exercise.answer);
    expect(new Set(exercise.options).size).toBe(exercise.options.length);
    expect([...exercise.options]).toEqual([...exercise.options].sort((a, b) => a - b));
    expect(exercise.options.length).toBeGreaterThanOrEqual(3);
  });

  it('word level gives one token, BPE something in between', () => {
    expect(tokenCount('word', 'kovanlarımızdaki')).toBe(1);
    const bpe = tokenCount('bpe', 'kovanlarımızdaki');
    expect(bpe).toBeGreaterThan(1);
    expect(bpe).toBeLessThan('kovanlarımızdaki'.length);
  });

  it('the character tokenizer has the smallest vocabulary on the sample corpus', () => {
    const { id, sizes } = smallestVocabulary();
    expect(id).toBe('character');
    expect(sizes.character).toBeLessThan(sizes.bpe!);
  });

  it('an unseen word is a single out-of-vocabulary token for the word tokenizer', () => {
    const word = 'kovancıklarımızdan';
    expect(SOURCES.some((source) => source.text.includes(word))).toBe(false);
    expect(unseenWordOutcome(word)).toBe('one-unknown');
  });
});
