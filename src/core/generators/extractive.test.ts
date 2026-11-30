import { describe, expect, it } from 'vitest';
import { textChunk } from '../testing/fixtures';
import type { AnalyzerOptions } from '../text/analyze';
import { isStopword } from '../text/stopwords';
import type { ScoredChunk } from '../types';
import { extractiveGenerator, generateExtractive, splitRows, splitSentences } from './extractive';
import { buildPrompt } from './prompt';

const ANALYZER: AnalyzerOptions = { casing: 'turkish', foldDiacritics: false, stemming: false };
const scored = (chunk: ReturnType<typeof textChunk>, rank: number): ScoredChunk => ({ chunk, score: 10 - rank, rank });

describe('sentence splitting', () => {
  it('splits prose into sentences with exact offsets, dropping headings and list markers', () => {
    const text = '# Başlık\nAna arı günde 2000 yumurta bırakır. Ağırlığı 0.2 gramdır!\n- Madde üç\n\n> Alıntı satırı';
    const spans = splitSentences(text);
    expect(spans.map((s) => s.text)).toEqual([
      'Ana arı günde 2000 yumurta bırakır.',
      'Ağırlığı 0.2 gramdır!',
      'Madde üç',
      'Alıntı satırı',
    ]);
    for (const span of spans) expect(text.slice(span.start, span.end)).toBe(span.text);
  });

  it('does not split after a full stop followed by a lower-case word or inside numbers', () => {
    expect(splitSentences('Örn. kovan 3.5 kg bal verir. Sonra biter.').map((s) => s.text)).toEqual([
      'Örn. kovan 3.5 kg bal verir.',
      'Sonra biter.',
    ]);
  });

  it('falls back to line splitting when a chunk cuts a quoted CSV field', () => {
    const cut = 'YK-09,2026-05-18,"İlaçlama takvimi';
    expect(() => splitRows(cut, 'kovan_no,tarih,not')).not.toThrow();
    expect(splitRows(cut, 'kovan_no,tarih,not').map((s) => s.text)).toEqual([cut]);
  });

  it('turns CSV rows into "column: value" pairs using the header prefix', () => {
    const text = 'YK-01,8\n"YK-02, yedek",6';
    const rows = splitRows(text, 'kovan_no,tahmini_bal_kg');
    expect(rows.map((r) => r.text)).toEqual(['kovan_no: YK-01; tahmini_bal_kg: 8', 'kovan_no: YK-02, yedek; tahmini_bal_kg: 6']);
    expect(text.slice(rows[1]!.start, rows[1]!.end)).toBe('"YK-02, yedek",6');
  });
});

describe('stopwords', () => {
  it('recognises Turkish question and function words in any casing', () => {
    for (const word of ['Kaç', 'NEDİR', 'hangi', 'mı', 've']) expect(isStopword(word), word).toBe(true);
    for (const word of ['arı', 'kovan', 'yumurta']) expect(isStopword(word), word).toBe(false);
  });
});

describe('extractive generator', () => {
  const source = 'Kovanda binlerce arı yaşar. Ana arı günde 2000 yumurta bırakabilir. Kışın arılar salkım olur.';
  const chunk = textChunk('c1', source, { start: 100 });

  it('answers with the best-supported sentence, cites its chunk and maps it into the source', () => {
    const answer = generateExtractive({ query: 'Ana arı günde kaç yumurta bırakır?', presented: [scored(chunk, 1)], analyzer: ANALYZER }, {});
    expect(answer.abstained).toBe(false);
    expect(answer.sentences).toHaveLength(1);
    const [sentence] = answer.sentences;
    expect(sentence!.text).toBe('Ana arı günde 2000 yumurta bırakabilir.');
    expect(sentence!.citation).toBe(1);
    expect(sentence!.range.start).toBe(100 + source.indexOf('Ana arı'));
    expect(sentence!.range.end - sentence!.range.start).toBe(sentence!.text.length);
    expect(sentence!.matchedTerms).not.toContain('kaç'); // a question word, ignored
    expect(answer.text).toBe('Ana arı günde 2000 yumurta bırakabilir. [1]');
    expect(answer.consideredSentences).toBe(3);
  });

  it('says "yeterli bilgi yok" when nothing was presented', () => {
    const answer = generateExtractive({ query: 'arı', presented: [], analyzer: ANALYZER }, {});
    expect(answer).toMatchObject({ abstained: true, reason: 'no-context', text: 'Yeterli bilgi yok.', sentences: [] });
  });

  it('says "yeterli bilgi yok" when no sentence supports the question enough', () => {
    const answer = generateExtractive({ query: 'Varroa ilacı hangi marka?', presented: [scored(chunk, 1)], analyzer: ANALYZER }, {});
    expect(answer).toMatchObject({ abstained: true, reason: 'no-support' });
    expect(answer.consideredSentences).toBe(3);
  });

  it('counts a sentence once when overlapping chunks both contain it', () => {
    const first = textChunk('a', source, { start: 0 });
    const second = textChunk('b', source.slice(28), { start: 28 });
    const answer = generateExtractive(
      { query: 'ana arı yumurta', presented: [scored(first, 1), scored(second, 2)], analyzer: ANALYZER },
      { maxSentences: 3 },
    );
    expect(answer.sentences.filter((s) => s.text.startsWith('Ana arı'))).toHaveLength(1);
  });

  it('respects the sentence limit and keeps answer sentences in source order', () => {
    const text = 'Bal nemi yüzde 18 olmalı. Nemli bal ekşir. Bal kavanozda saklanır.';
    const answer = generateExtractive(
      { query: 'bal', presented: [scored(textChunk('x', text), 1)], analyzer: ANALYZER },
      { maxSentences: 2, minSupport: 0.1 },
    );
    expect(answer.sentences).toHaveLength(2);
    expect(answer.sentences[0]!.range.start).toBeLessThan(answer.sentences[1]!.range.start);
  });

  it('matches inflected forms through its own suffix stripping', () => {
    const presented = [scored(textChunk('k', 'Güçlü bir koloni yazın 60 bin arıya ulaşır.'), 1)];
    const withStemming = generateExtractive({ query: 'kolonide kaç arı bulunur', presented, analyzer: ANALYZER }, { minSupport: 0.5 });
    const without = generateExtractive({ query: 'kolonide kaç arı bulunur', presented, analyzer: ANALYZER }, { minSupport: 0.5, stemming: false });
    expect(withStemming.abstained).toBe(false);
    expect(without.abstained).toBe(true);
  });

  it('is registered as a simulation with valid defaults', () => {
    expect(extractiveGenerator.implementation).toBe('simulation');
    expect(extractiveGenerator.generate({ query: 'yumurta', presented: [scored(chunk, 1)], analyzer: ANALYZER }, {}).abstained).toBe(false);
  });
});

describe('prompt', () => {
  it('numbers the presented chunks the way the answer cites them', () => {
    const prompt = buildPrompt('Soru?', [scored(textChunk('a', 'Birinci.'), 1), scored(textChunk('b', 'İkinci.'), 2)]);
    expect(prompt).toContain('[1] ');
    expect(prompt).toContain('[2] ');
    expect(prompt.indexOf('Birinci.')).toBeLessThan(prompt.indexOf('İkinci.'));
    expect(prompt.endsWith('Soru: Soru?')).toBe(true);
  });
});
