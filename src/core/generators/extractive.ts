import type { AnswerSentence, GeneratedAnswer, Generator, GeneratorInput } from '../components';
import { parseCsv } from '../loaders/csv';
import { booleanParam, numberParam, resolveParams, type ParamSpec, type ParamValues } from '../params';
import { analyze } from '../text/analyze';
import { isStopword } from '../text/stopwords';
import type { CharRange, ScoredChunk } from '../types';

/**
 * Extractive answer generation: the answer is built only from sentences of
 * the presented chunks, each with a citation to its chunk, so it can never
 * state anything the sources do not say.
 *
 *   1. Split every presented chunk into sentences (CSV chunks: one row
 *      each, written as "column: value" pairs). Markdown headings are skipped.
 *   2. Analyse the question like the retriever does (optionally with suffix
 *      stripping) and drop Turkish question and function words ("kaç",
 *      "nedir", "hangi", …): they describe the question, not its topic.
 *      Weight each remaining query term by how rare it is among the sentences:
 *        w(t) = ln(1 + (S + 1) / (sf(t) + 1))
 *      S = number of sentences, sf(t) = sentences containing t.
 *   3. Support of a sentence = Σ w(t) over the query terms it contains,
 *      divided by Σ w(t) over all query terms (0–1).
 *   4. Keep sentences with support ≥ the threshold; take the best one and
 *      at most `maxSentences − 1` others whose support is at least 60 % of
 *      the best. Overlapping sentences (overlapping chunks) count once.
 *   5. Print them in source order with "[n]" citing the n-th presented chunk.
 *
 * If no sentence reaches the threshold the generator says "yeterli bilgi
 * yok", even when the ranking stage presented chunks: a second safety net.
 */

const PARAMS: readonly ParamSpec[] = [
  {
    kind: 'number',
    key: 'maxSentences',
    label: 'En fazla cümle',
    description: 'Cevaba alınacak en fazla cümle sayısı.',
    min: 1,
    max: 5,
    step: 1,
    default: 2,
  },
  {
    kind: 'number',
    key: 'minSupport',
    label: 'Cümle desteği eşiği',
    description:
      'Bir cümlenin cevaba girebilmesi için sorgu terimlerinin (nadirliğe göre ağırlıklı) en az bu oranını içermesi gerekir. Hiçbir cümle eşiğe ulaşmazsa üretici “yeterli bilgi yok” der.',
    min: 0.05,
    max: 1,
    step: 0.05,
    default: 0.4,
  },
  {
    kind: 'boolean',
    key: 'stemming',
    label: 'Cümle eşleştirmede ek kırpma',
    description: 'Açıkken “kolonide” ile “koloni” aynı terim sayılır. Getiricinin ayarından bağımsızdır; yalnızca cümle seçimini etkiler.',
    default: true,
  },
];

const RELATIVE_CUTOFF = 0.6;

export interface SentenceSpan {
  /** Offsets into the chunk text. */
  readonly start: number;
  readonly end: number;
  /** Text shown in the answer (list and quote markers removed). */
  readonly text: string;
  /** Text used for matching (for CSV rows: header and row). */
  readonly matchText: string;
}

const BOUNDARY = /[.!?…]+["'”’)]*(?=\s+["'“‘(]?[A-ZÇĞİÖŞÜ0-9])/gu;
const LEADING_MARKER = /^(?:>\s*)*(?:[-*+]\s+|\d+[.)]\s+)?/u;

/** Splits prose into sentence spans; headings and empty lines are dropped. */
export function splitSentences(text: string): SentenceSpan[] {
  const spans: SentenceSpan[] = [];
  let lineStart = 0;
  for (const line of text.split('\n')) {
    const offset = lineStart;
    lineStart += line.length + 1;
    if (/^\s*#{1,6}\s/.test(line) || !line.trim()) continue;
    const marker = LEADING_MARKER.exec(line)?.[0].length ?? 0;
    let start = marker;
    const cuts: number[] = [];
    for (const match of line.matchAll(BOUNDARY)) cuts.push(match.index + match[0].length);
    cuts.push(line.length);
    for (const cut of cuts) {
      const raw = line.slice(start, cut);
      const lead = raw.length - raw.trimStart().length;
      const body = raw.trim();
      if (body.length > 0 && /\p{L}|\p{N}/u.test(body)) {
        const s = offset + start + lead;
        spans.push({ start: s, end: s + body.length, text: body, matchText: body });
      }
      start = cut;
    }
  }
  return spans;
}

/**
 * One span per CSV row, written as "column: value; …" using the header in the
 * chunk's context prefix. A chunk cut inside a quoted field (fixed-size
 * chunking ignores CSV structure) is not valid CSV; it is split by lines.
 */
export function splitRows(text: string, header: string | undefined): SentenceSpan[] {
  let records: ReturnType<typeof parseCsv>;
  let columns: readonly string[] = [];
  try {
    records = parseCsv(text);
    columns = header ? (parseCsv(header)[0]?.fields ?? []) : [];
  } catch {
    return splitSentences(text);
  }
  return records.map((record) => {
    const shown = columns.length === record.fields.length
      ? record.fields.map((value, i) => `${columns[i]}: ${value}`).join('; ')
      : record.fields.join(', ');
    return { start: record.range.start, end: record.range.end, text: shown, matchText: shown };
  });
}

function sentencesOf(candidate: ScoredChunk): SentenceSpan[] {
  const { chunk } = candidate;
  return chunk.metadata.sourceType === 'csv' ? splitRows(chunk.text, chunk.contextPrefix) : splitSentences(chunk.text);
}

const overlaps = (a: CharRange, b: CharRange) => a.start < b.end && b.start < a.end;

export function generateExtractive(input: GeneratorInput, values: ParamValues): GeneratedAnswer {
  const p = resolveParams(PARAMS, values);
  const maxSentences = numberParam(p, 'maxSentences');
  const minSupport = numberParam(p, 'minSupport');
  if (input.presented.length === 0) {
    return { abstained: true, reason: 'no-context', text: 'Yeterli bilgi yok.', sentences: [], consideredSentences: 0 };
  }
  const analyzer = { ...input.analyzer, stemming: booleanParam(p, 'stemming') };
  const queryTerms = [...new Set(analyze(input.query, analyzer).filter((t) => !isStopword(t.surface)).map((t) => t.term))];
  const pool = input.presented.flatMap((candidate, index) =>
    sentencesOf(candidate).map((span) => ({
      candidate,
      citation: index + 1,
      span,
      terms: new Set(analyze(span.matchText, analyzer).map((t) => t.term)),
    })),
  );
  const total = pool.length;
  const weight = new Map(
    queryTerms.map((term) => {
      const sf = pool.filter((entry) => entry.terms.has(term)).length;
      return [term, Math.log(1 + (total + 1) / (sf + 1))] as const;
    }),
  );
  const weightSum = [...weight.values()].reduce((sum, w) => sum + w, 0);
  const scored = pool
    .map((entry, order) => {
      const matchedTerms = queryTerms.filter((term) => entry.terms.has(term));
      const support = weightSum === 0 ? 0 : matchedTerms.reduce((sum, term) => sum + weight.get(term)!, 0) / weightSum;
      return { ...entry, matchedTerms, support, order };
    })
    .filter((entry) => entry.support >= minSupport && entry.matchedTerms.length > 0)
    // Higher support first; ties: better-ranked chunk, then earlier sentence.
    .sort((x, y) => y.support - x.support || x.citation - y.citation || x.order - y.order);

  const chosen: typeof scored = [];
  for (const entry of scored) {
    if (chosen.length >= maxSentences) break;
    if (chosen.length > 0 && entry.support < chosen[0]!.support * RELATIVE_CUTOFF) break;
    const base = entry.candidate.chunk.metadata.range.start;
    const range = { start: base + entry.span.start, end: base + entry.span.end };
    const duplicate = chosen.some((other) => {
      const otherBase = other.candidate.chunk.metadata.range.start;
      return (
        other.candidate.chunk.metadata.sourceId === entry.candidate.chunk.metadata.sourceId &&
        overlaps(range, { start: otherBase + other.span.start, end: otherBase + other.span.end })
      );
    });
    if (!duplicate) chosen.push(entry);
  }

  if (chosen.length === 0) {
    return { abstained: true, reason: 'no-support', text: 'Yeterli bilgi yok.', sentences: [], consideredSentences: total };
  }

  const sentences: AnswerSentence[] = chosen
    .sort((x, y) => x.citation - y.citation || x.span.start - y.span.start)
    .map((entry) => {
      const { chunk } = entry.candidate;
      const base = chunk.metadata.range.start;
      return {
        text: entry.span.text,
        citation: entry.citation,
        chunkId: chunk.id,
        sourceId: chunk.metadata.sourceId,
        sourceTitle: chunk.metadata.sourceTitle,
        range: { start: base + entry.span.start, end: base + entry.span.end },
        score: entry.support,
        matchedTerms: entry.matchedTerms,
      };
    });
  const text = sentences
    .map((sentence) => {
      const body = /[.!?…]$/u.test(sentence.text) ? sentence.text : `${sentence.text}.`;
      return `${body} [${sentence.citation}]`;
    })
    .join(' ');
  return { abstained: false, reason: null, text, sentences, consideredSentences: total };
}

export const extractiveGenerator: Generator = {
  id: 'extractive',
  label: 'Alıntılayan yanıt üretici',
  description:
    'Cevabı yalnızca sunulan parçalardaki cümlelerden kurar ve her cümlenin hangi parçadan geldiğini [n] ile gösterir. Sorgu terimlerini (nadirliğe göre ağırlıklı) en iyi destekleyen cümleleri seçer; hiçbir cümle yeterince desteklemiyorsa “yeterli bilgi yok” der. Bir dil modeli gibi yeni cümle yazmaz, bu yüzden kaynakta olmayan bir şey söyleyemez.',
  implementation: 'simulation',
  params: PARAMS,
  generate: generateExtractive,
};
