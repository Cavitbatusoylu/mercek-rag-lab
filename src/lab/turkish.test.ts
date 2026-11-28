import { describe, expect, it } from 'vitest';
import { resolveConfig } from '../core/pipeline/config';
import { getReport, REGISTRIES } from './runs';
import {
  analysisSteps,
  ANALYSIS_VARIANTS,
  casingQuestions,
  changedQuestionIds,
  codePoints,
  getTokenizerModel,
  normalizationStudy,
  tokenizeWords,
} from './turkish';

describe('tokenizeWords', () => {
  it('groups tokens by word and drops punctuation', () => {
    const words = tokenizeWords(getTokenizerModel('character'), 'Arı, bal.');
    expect(words.map((w) => w.word)).toEqual(['Arı', 'bal']);
    expect(words.map((w) => w.tokens.map((t) => t.text).join(''))).toEqual(['Arı', 'bal']);
  });

  it('word level: one token per word, unseen forms are out of vocabulary', () => {
    const [seen, unseen] = tokenizeWords(getTokenizerModel('word'), 'kovan kovancıklarımızdan');
    expect(seen).toMatchObject({ unknown: 0 });
    expect(seen!.tokens).toHaveLength(1);
    expect(unseen).toMatchObject({ unknown: 1 });
  });

  it('BPE splits a long inflected word into known pieces that rebuild it exactly', () => {
    const [word] = tokenizeWords(getTokenizerModel('bpe', { merges: 300 }), 'kovanlarımızdaki');
    expect(word!.tokens.length).toBeGreaterThan(1);
    expect(word!.tokens.length).toBeLessThan('kovanlarımızdaki'.length);
    expect(word!.tokens.map((t) => t.text).join('')).toBe('kovanlarımızdaki');
    expect(word!.unknown).toBe(0);
  });

  it('caches trained models per parameter set', () => {
    expect(getTokenizerModel('bpe', { merges: 100 })).toBe(getTokenizerModel('bpe', { merges: 100 }));
    expect(getTokenizerModel('bpe', { merges: 100 })).not.toBe(getTokenizerModel('bpe', { merges: 200 }));
  });
});

describe('analysisSteps', () => {
  it('shows where naive lower-casing breaks Turkish İ and I', () => {
    const [ilac, isi] = analysisSteps('İLAÇLAMA ISI');
    expect(ilac!.turkishLower).toBe('ilaçlama');
    expect(ilac!.naiveLower).not.toBe('ilaçlama');
    expect(codePoints(ilac!.naiveLower).slice(0, 2)).toEqual(['U+0069', 'U+0307']);
    expect(isi!.turkishLower).toBe('ısı');
    expect(isi!.naiveLower).toBe('isi');
  });

  it('strips suffixes before folding diacritics', () => {
    const [word] = analysisSteps('Kovanların');
    expect(word!.stemmed.length).toBeLessThan('kovanların'.length);
    expect(word!.folded).not.toMatch(/[çğıöşü]/);
  });
});

describe('normalizationStudy', () => {
  const chunker = { id: 'structural', params: {} };
  const study = normalizationStudy(chunker);

  it('runs all eight variants with only the analysis changed', () => {
    expect(study).toHaveLength(8);
    expect(new Set(study.map((row) => JSON.stringify(row.options))).size).toBe(8);
    expect(ANALYSIS_VARIANTS[0]).toEqual({ casing: 'turkish', stemming: false, foldDiacritics: false });
    const baseline = getReport(resolveConfig(REGISTRIES, { chunker }));
    expect(study[0]!.report.metrics.map((m) => m.mean)).toEqual(baseline.metrics.map((m) => m.mean));
  });

  it('suffix stripping shrinks the index vocabulary', () => {
    for (const row of study.filter((r) => r.options.stemming)) {
      const without = study.find((r) => r.options.casing === row.options.casing && r.options.foldDiacritics === row.options.foldDiacritics && !r.options.stemming)!;
      expect(row.vocabularySize!).toBeLessThan(without.vocabularySize!);
    }
  });

  it('counts found evidence overall and per studied tag consistently', () => {
    for (const row of study) {
      expect(row.found).toBe(row.report.diagnosisCounts.found);
      expect(row.found).toBeLessThanOrEqual(row.spans);
      for (const tag of row.tags) expect(tag.found).toBeLessThanOrEqual(tag.spans);
    }
    expect(study[0]!.tags.find((t) => t.tag === 'morphology')!.spans).toBeGreaterThan(0);
  });

  it('lists the questions whose diagnosis changes', () => {
    expect(changedQuestionIds(study[0]!.report, study[0]!.report)).toEqual([]);
    const stemmed = study.find((r) => r.options.casing === 'turkish' && r.options.stemming && !r.options.foldDiacritics)!;
    expect(changedQuestionIds(study[0]!.report, stemmed.report)).toContain('q14');
  });
});

describe('casingQuestions', () => {
  it('finds the terms naive lower-casing gets wrong in the casing questions', () => {
    const study = normalizationStudy({ id: 'structural', params: {} });
    const turkish = study.find((r) => r.options.casing === 'turkish' && !r.options.stemming && !r.options.foldDiacritics)!;
    const naive = study.find((r) => r.options.casing === 'naive' && !r.options.stemming && !r.options.foldDiacritics)!;
    const rows = casingQuestions(turkish.report, naive.report);
    expect(rows.map((r) => r.questionId)).toContain('q19');
    const q19 = rows.find((r) => r.questionId === 'q19')!;
    expect(q19.differing.map((d) => d.turkish)).toEqual(expect.arrayContaining(['kooperatif', 'toplanır']));
    expect(q19.differing.every((d) => d.turkish !== d.naive)).toBe(true);
  });
});

describe('observation stated in the README (structural chunking)', () => {
  const study = normalizationStudy({ id: 'structural', params: {} });
  const row = (casing: string, stemming: boolean, foldDiacritics: boolean) =>
    study.find((r) => r.options.casing === casing && r.options.stemming === stemming && r.options.foldDiacritics === foldDiacritics)!;

  it('naive lower-casing never scores below Turkish lower-casing on this set', () => {
    for (const stemming of [false, true]) {
      for (const fold of [false, true]) {
        const turkish = row('turkish', stemming, fold);
        const naive = row('naive', stemming, fold);
        naive.report.metrics.forEach((metric, i) => expect(metric.mean!).toBeGreaterThanOrEqual(turkish.report.metrics[i]!.mean!));
      }
    }
  });

  it('with stemming (no folding) it finds exactly one more evidence span', () => {
    expect(row('naive', true, false).found).toBe(row('turkish', true, false).found + 1);
  });
});
