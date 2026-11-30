import { applyCasing } from './normalize';

/**
 * Turkish question and function words. They carry the form of a question
 * ("kaç", "nedir", "hangi") rather than its topic, and they rarely occur in
 * the sentence that answers it, so the answer generator ignores them when
 * it measures how well a sentence supports a question. Retrievers keep
 * them: BM25 already gives such frequent words a low idf.
 */
export const TURKISH_STOPWORDS: ReadonlySet<string> = new Set([
  // question words
  'ne', 'neden', 'nedir', 'nelerdir', 'nesi', 'neyi', 'neye', 'nerede', 'nereye', 'nereden', 'neresi', 'nasıl', 'nasıldır',
  'niçin', 'niye', 'kaç', 'kaçtır', 'kaçta', 'kaçıncı', 'hangi', 'hangisi', 'hangileri', 'hangisidir', 'kim', 'kimdir',
  'kimler', 'kimlere', 'kime', 'kimi', 'zaman', 'kadar', 'kadardır',
  // question idioms: "ne işe yarar", "ne demek", "ne anlama gelir"
  'işe', 'yarar', 'demek', 'anlama', 'gelir',
  // question particles
  'mi', 'mı', 'mu', 'mü', 'midir', 'mıdır', 'mudur', 'müdür', 'mısın', 'misin',
  // conjunctions, determiners, postpositions and auxiliaries
  've', 'veya', 'ya', 'yahut', 'ile', 'ama', 'fakat', 'ancak', 'de', 'da', 'ki', 'bu', 'şu', 'o', 'bir', 'için', 'gibi',
  'daha', 'en', 'çok', 'olan', 'olarak', 'olur', 'olabilir', 'olmalı', 'oldu', 'ise', 'her', 'hiç', 'değil', 'var', 'yok',
]);

/** True when the word (in any casing) is a Turkish question or function word. */
export function isStopword(word: string): boolean {
  return TURKISH_STOPWORDS.has(applyCasing(word, 'turkish'));
}
