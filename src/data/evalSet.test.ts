import { describe, expect, it } from 'vitest';
import type { EvalQuestion } from '../core/types';
import { EVAL_SET, parseEvalSet, validateEvalSet } from './evalSet';
import { SOURCES } from './sources';

describe('bundled evaluation set', () => {
  it('passes every content rule against the bundled sources', () => {
    expect(validateEvalSet(EVAL_SET, SOURCES)).toEqual([]);
  });

  it('has 30 questions: 25 answerable and 5 not answerable from the sources', () => {
    expect(EVAL_SET).toHaveLength(30);
    expect(EVAL_SET.filter((q) => q.answerable)).toHaveLength(25);
    expect(EVAL_SET.filter((q) => !q.answerable)).toHaveLength(5);
  });

  it('every evidence quote is exactly the text at its range', () => {
    const byId = new Map(SOURCES.map((source) => [source.id, source]));
    for (const question of EVAL_SET) {
      for (const span of question.evidence) {
        expect(byId.get(span.sourceId)!.text.slice(span.start, span.end), question.id).toBe(span.quote);
      }
    }
  });

  it('uses every source', () => {
    const used = new Set(EVAL_SET.flatMap((q) => q.evidence.map((span) => span.sourceId)));
    expect([...used].sort()).toEqual(SOURCES.map((source) => source.id).sort());
  });

  it('covers the Turkish-specific cases the lab demonstrates', () => {
    for (const tag of ['morphology', 'casing', 'diacritics', 'paraphrase', 'multi-evidence', 'cross-source'] as const) {
      expect(EVAL_SET.some((q) => q.tags.includes(tag)), tag).toBe(true);
    }
  });
});

describe('validateEvalSet', () => {
  const base = EVAL_SET[0]!;
  const withChanges = (changes: Partial<EvalQuestion>): EvalQuestion[] => [{ ...base, ...changes }];

  it('reports a range that no longer matches its quote', () => {
    const [span] = base.evidence;
    const shifted = { ...span!, start: span!.start + 1, end: span!.end + 1 };
    expect(validateEvalSet(withChanges({ evidence: [shifted] }), SOURCES).join('\n')).toMatch(/does not match the quote/);
  });

  it('reports an out-of-range span and an unknown source', () => {
    const [span] = base.evidence;
    expect(validateEvalSet(withChanges({ evidence: [{ ...span!, end: 10_000_000 }] }), SOURCES).join('\n')).toMatch(/outside/);
    expect(validateEvalSet(withChanges({ evidence: [{ ...span!, sourceId: 'nope' }] }), SOURCES).join('\n')).toMatch(/unknown source/);
  });

  it('reports answerability inconsistencies', () => {
    expect(validateEvalSet(withChanges({ evidence: [] }), SOURCES).join('\n')).toMatch(/no evidence/);
    expect(validateEvalSet(withChanges({ answerable: false }), SOURCES).join('\n')).toMatch(/unanswerable but has evidence/);
  });

  it('reports structural tags that disagree with the data', () => {
    const issues = validateEvalSet(withChanges({ tags: [...base.tags, 'table'] }), SOURCES).join('\n');
    expect(issues).toMatch(/tag "table" should be absent/);
  });

  it('reports a "diacritics" question that uses Turkish letters', () => {
    const issues = validateEvalSet(withChanges({ tags: [...base.tags, 'diacritics'] }), SOURCES).join('\n');
    expect(issues).toMatch(/diacritics/);
  });

  it('reports non-sequential ids', () => {
    expect(validateEvalSet(withChanges({ id: 'q07' }), SOURCES).join('\n')).toMatch(/expected id q01/);
  });
});

describe('parseEvalSet', () => {
  it.each([
    ['missing questions array', {}],
    ['unknown tag', { questions: [{ id: 'q01', question: 'x', answerable: false, answer: null, evidence: [], tags: ['zor'] }] }],
    ['negative offset', { questions: [{ id: 'q01', question: 'x', answerable: true, answer: 'y', tags: [], evidence: [{ sourceId: 's', start: -1, end: 2, quote: 'a' }] }] }],
    ['non-boolean answerable', { questions: [{ id: 'q01', question: 'x', answerable: 'yes', answer: null, evidence: [], tags: [] }] }],
  ])('rejects %s', (_label, input) => {
    expect(() => parseEvalSet(input)).toThrow();
  });
});
