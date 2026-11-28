import type { Tokenizer, TokenizerModel } from '../components';
import { numberParam, resolveParams, type ParamSpec } from '../params';
import { findWords, segment } from '../text/words';
import type { Token } from '../types';
import { encodeWord, trainBpe } from './bpe';

/**
 * Educational tokenizers. They are real implementations of each algorithm,
 * run on the small sample corpus, but they are NOT the tokenizer of any
 * production language model: hence the "Simülasyon" label.
 *
 * All three skip whitespace. A token without an `id` is out of vocabulary:
 * it did not occur in the corpus the tokenizer was prepared on.
 */

function buildVocabulary(symbols: Iterable<string>): Map<string, number> {
  const vocabulary = new Map<string, number>();
  for (const symbol of symbols) if (!vocabulary.has(symbol)) vocabulary.set(symbol, vocabulary.size);
  return vocabulary;
}

function withId(text: string, start: number, end: number, vocabulary: ReadonlyMap<string, number>): Token {
  const id = vocabulary.get(text);
  const range = { start, end };
  return id === undefined ? { text, range } : { text, range, id };
}

export const wordTokenizer: Tokenizer = {
  id: 'word',
  label: 'Kelime tabanlı',
  description:
    'Her sözcük ve her noktalama işareti bir token’dır. Sözlüğü, örnek kaynaklarda geçen sözcük biçimlerinden oluşur; Türkçede aynı sözcüğün her eki ayrı bir giriş gerektirdiği için sözlük hızla büyür ve kaynaklarda geçmeyen biçimler sözlük dışı kalır.',
  implementation: 'simulation',
  params: [],
  prepare(corpus) {
    const vocabulary = buildVocabulary(corpus.flatMap((text) => segment(text).map((span) => span.text)));
    return {
      vocabularySize: vocabulary.size,
      tokenize: (text) => segment(text).map((span) => withId(span.text, span.start, span.end, vocabulary)),
    };
  },
};

export const characterTokenizer: Tokenizer = {
  id: 'character',
  label: 'Karakter tabanlı',
  description:
    'Boşluk dışındaki her karakter bir token’dır. Sözlük çok küçüktür ve neredeyse hiç sözlük dışı token oluşmaz, ama bir sözcük çok sayıda token’a bölünür.',
  implementation: 'simulation',
  params: [],
  prepare(corpus) {
    const vocabulary = buildVocabulary(corpus.flatMap((text) => Array.from(text).filter((char) => !/\s/.test(char))));
    return {
      vocabularySize: vocabulary.size,
      tokenize(text) {
        const tokens: Token[] = [];
        let offset = 0;
        for (const char of text) {
          if (!/\s/.test(char)) tokens.push(withId(char, offset, offset + char.length, vocabulary));
          offset += char.length;
        }
        return tokens;
      },
    };
  },
};

const BPE_PARAMS: readonly ParamSpec[] = [
  {
    kind: 'number',
    key: 'merges',
    label: 'Birleştirme sayısı',
    description:
      'Eğitimde en sık yan yana gelen sembol çifti bu kadar kez birleştirilir. En az iki kez geçen çift kalmadığında eğitim erken durur.',
    min: 0,
    max: 2000,
    step: 10,
    default: 300,
  },
];

export const bpeTokenizer: Tokenizer = {
  id: 'bpe',
  label: 'BPE (küçük, tarayıcıda eğitilir)',
  description:
    'Byte-pair encoding: karakterlerden başlar ve örnek kaynaklarda en sık yan yana gelen çiftleri adım adım birleştirerek alt sözcük birimleri öğrenir. Sık geçen ekler ve kökler tek token olur, nadir sözcükler parçalara bölünür. Burada yalnızca bu küçük korpus üzerinde eğitilir.',
  implementation: 'simulation',
  params: BPE_PARAMS,
  prepare(corpus, values): TokenizerModel {
    const p = resolveParams(BPE_PARAMS, values);
    const model = trainBpe(corpus, numberParam(p, 'merges'));
    const vocabulary = buildVocabulary([...model.alphabet, ...model.merges.map(([a, b]) => a + b)]);
    const cache = new Map<string, string[]>();
    return {
      vocabularySize: vocabulary.size,
      tokenize(text) {
        const tokens: Token[] = [];
        for (const span of segment(text)) {
          let pieces = cache.get(span.text);
          if (!pieces) {
            pieces = span.kind === 'word' ? encodeWord(span.text, model.ranks) : [span.text];
            cache.set(span.text, pieces);
          }
          let offset = span.start;
          for (const piece of pieces) {
            tokens.push(withId(piece, offset, offset + piece.length, vocabulary));
            offset += piece.length;
          }
        }
        return tokens;
      },
    };
  },
};

export interface FertilityResult {
  readonly words: number;
  /** Tokens that fall inside words (punctuation tokens are not counted). */
  readonly tokens: number;
  /** Tokens per word, or null when the text has no words. */
  readonly tokensPerWord: number | null;
}

/**
 * Tokenizer "fertility": the average number of tokens a word is split into.
 * Word-level tokenization gives exactly 1; character-level gives the mean
 * word length; subword tokenizers fall in between.
 */
export function fertility(model: TokenizerModel, text: string): FertilityResult {
  const words = findWords(text);
  const tokens = model.tokenize(text);
  let inWords = 0;
  let w = 0;
  for (const token of tokens) {
    while (w < words.length && words[w]!.end <= token.range.start) w += 1;
    const word = words[w];
    if (word && token.range.start >= word.start && token.range.end <= word.end) inWords += 1;
  }
  return {
    words: words.length,
    tokens: inWords,
    tokensPerWord: words.length === 0 ? null : inWords / words.length,
  };
}
