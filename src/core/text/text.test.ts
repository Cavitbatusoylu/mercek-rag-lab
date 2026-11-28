import { describe, expect, it } from 'vitest';
import { analyze } from './analyze';
import { applyCasing, foldDiacritics, naiveLowerCase, turkishLowerCase } from './normalize';
import { stemTurkish } from './stem';
import { findWords, segment } from './words';

const words = (text: string) => findWords(text).map((word) => word.text);

describe('findWords', () => {
  it('keeps Turkish letters and apostrophe suffixes inside words', () => {
    expect(words("Aidatı 600 TL'dir; Dere Boyu'ndaki kovanlar.")).toEqual([
      'Aidatı',
      '600',
      "TL'dir",
      'Dere',
      "Boyu'ndaki",
      'kovanlar',
    ]);
  });

  it('joins digit groups with "." only, and splits hyphens and commas', () => {
    expect(words('YK-08,2026-06-15,0.9,16 ve 1.500 yumurta, yüzde 18\'in')).toEqual([
      'YK', '08', '2026', '06', '15', '0.9', '16', 've', '1.500', 'yumurta', 'yüzde', "18'in",
    ]);
  });

  it('reports exact offsets into the input', () => {
    const text = '  İşçi  arılar\n';
    for (const word of findWords(text)) expect(text.slice(word.start, word.end)).toBe(word.text);
  });

  it('segment() adds punctuation marks and skips whitespace', () => {
    expect(segment('Bal, (nektar)!').map((s) => `${s.kind}:${s.text}`)).toEqual([
      'word:Bal', 'punctuation:,', 'punctuation:(', 'word:nektar', 'punctuation:)', 'punctuation:!',
    ]);
  });
});

describe('Turkish case normalisation', () => {
  it('maps İ → i and I → ı', () => {
    expect(turkishLowerCase('KOOPERATİF GENEL KURULU TOPLANIR')).toBe('kooperatif genel kurulu toplanır');
    expect(turkishLowerCase('IĞDIR İzmir ılık')).toBe('ığdır izmir ılık');
  });

  it('keeps the string length (one code unit per letter)', () => {
    const text = 'İİIIiı';
    expect(turkishLowerCase(text)).toHaveLength(text.length);
  });

  it('documents what goes wrong with the default lower-casing', () => {
    expect(naiveLowerCase('TOPLANIR')).toBe('toplanir'); // not "toplanır"
    expect(naiveLowerCase('İlaçlama')).toBe('i̇laçlama'); // extra combining dot
    expect(naiveLowerCase('İlaçlama')).not.toBe('ilaçlama');
  });

  it('casing "none" leaves text untouched', () => {
    expect(applyCasing('İşçi', 'none')).toBe('İşçi');
  });
});

describe('foldDiacritics', () => {
  it('folds Turkish letters and circumflexes', () => {
    expect(foldDiacritics('çğıöşü ÇĞİÖŞÜ tezgâh')).toBe('cgiosu CGIOSU tezgah');
  });

  it('also removes the stray dot left by naive lower-casing', () => {
    expect(foldDiacritics(naiveLowerCase('İlaçlama'))).toBe('ilaclama');
  });
});

describe('stemTurkish (heuristic)', () => {
  it.each([
    ['arılar', 'arı'],
    ['arıların', 'arı'],
    ['arılara', 'arı'],
    ['kovanlarda', 'kovan'],
    ['kovandaki', 'kovan'],
    ['kovandan', 'kovan'],
    ['kovanlarının', 'kovan'],
    ['görevleri', 'görev'],
    ['görevi', 'görev'],
    ['bala', 'bal'],
    ['balın', 'bal'],
    ['nemi', 'nem'],
    ['yazın', 'yaz'],
    ['üyeler', 'üye'],
    ["tl'dir", 'tl'],
    ["18'in", '18'],
  ])('%s → %s', (word, stem) => {
    expect(stemTurkish(word)).toBe(stem);
  });

  it('never leaves fewer than three letters', () => {
    expect(stemTurkish('ana')).toBe('ana');
    expect(stemTurkish('arı')).toBe('arı');
    expect(stemTurkish('üye')).toBe('üye');
  });

  it('maps inflected forms of the same word to the same stem', () => {
    const forms = ['koloni', 'kolonide', 'kolonisi', 'koloninin'];
    expect(new Set(forms.map(stemTurkish)).size).toBe(1);
  });

  it('documents a known limitation: genitive "-nın" vs "-ın" cannot be told apart', () => {
    // "arı-nın" needs "-nın" stripped, "kovan-ın" needs "-ın". Without a
    // dictionary the longest match wins, so "kovanında" is over-stripped.
    expect(stemTurkish('arının')).toBe('arı');
    expect(stemTurkish('kovanında')).toBe('kov');
  });

  it('handles diacritic-free spellings consistently with folded stems', () => {
    expect(foldDiacritics(stemTurkish('arilara'))).toBe(foldDiacritics(stemTurkish('arılara')));
    expect(foldDiacritics(stemTurkish('arilari'))).toBe(foldDiacritics(stemTurkish('arıları')));
  });
});

describe('analyze', () => {
  const plain = { casing: 'none', foldDiacritics: false, stemming: false } as const;
  const turkish = { casing: 'turkish', foldDiacritics: false, stemming: false } as const;
  const terms = (text: string, options: Parameters<typeof analyze>[1]) => analyze(text, options).map((t) => t.term);

  it('keeps offsets of the original text whatever the normalisation', () => {
    const text = 'KOOPERATİF Genel Kurulu';
    for (const term of analyze(text, { casing: 'naive', foldDiacritics: true, stemming: true })) {
      expect(text.slice(term.start, term.end)).toBe(term.surface);
    }
  });

  it('makes an upper-case question match lower-case text only with Turkish casing', () => {
    const question = terms('KOOPERATİF GENEL KURULU HANGİ GÜN TOPLANIR?', turkish);
    const source = terms('Genel kurul her yıl şubat ayının ilk cumartesi günü toplanır.', turkish);
    expect(question).toContain('toplanır');
    expect(source).toContain('toplanır');
    const naiveQuestion = terms('TOPLANIR', { ...turkish, casing: 'naive' });
    expect(naiveQuestion).toEqual(['toplanir']);
  });

  it('applies stemming before folding', () => {
    expect(terms('Arılara', { casing: 'turkish', foldDiacritics: true, stemming: true })).toEqual(['ari']);
    expect(terms('arilara', { casing: 'turkish', foldDiacritics: true, stemming: true })).toEqual(['ari']);
  });

  it('drops punctuation', () => {
    expect(terms('Bal, nektar!', plain)).toEqual(['Bal', 'nektar']);
  });
});
