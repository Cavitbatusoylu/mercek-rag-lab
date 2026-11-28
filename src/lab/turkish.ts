import type { TokenizerModel } from '../core/components';
import { resolveConfig, type ComponentChoice } from '../core/pipeline/config';
import type { EvaluationReport } from '../core/pipeline/trace';
import { applyCasing, foldDiacritics, type CasingMode } from '../core/text/normalize';
import { stemTurkish } from '../core/text/stem';
import { findWords } from '../core/text/words';
import type { QuestionTag, Token } from '../core/types';
import { SOURCES } from '../data/sources';
import { getReport, REGISTRIES } from './runs';

/**
 * Computations behind the "Türkçe katmanı" page: how the educational
 * tokenizers split Turkish words, and how case folding, diacritic folding
 * and suffix stripping change BM25 on the evaluation set.
 */

/** The tokenizers learn their vocabulary from the same sample sources the lab searches. */
export const TOKENIZER_CORPUS: readonly string[] = SOURCES.map((source) => source.text);

const models = new Map<string, TokenizerModel>();

/** Prepared tokenizer for an id and parameters; training (BPE) runs once per combination. */
export function getTokenizerModel(id: string, params: Readonly<Record<string, unknown>> = {}): TokenizerModel {
  const tokenizer = REGISTRIES.tokenizers.require(id);
  const key = `${id}|${JSON.stringify(params)}`;
  let model = models.get(key);
  if (!model) {
    model = tokenizer.prepare(TOKENIZER_CORPUS, params as Record<string, never>);
    models.set(key, model);
  }
  return model;
}

export interface TokenizedWord {
  readonly word: string;
  readonly start: number;
  readonly end: number;
  readonly tokens: readonly Token[];
  /** Tokens without a vocabulary id: the form never occurred in the corpus. */
  readonly unknown: number;
}

/** Groups a tokenizer's output by word; tokens outside words (punctuation) are dropped. */
export function tokenizeWords(model: TokenizerModel, text: string): TokenizedWord[] {
  const tokens = model.tokenize(text);
  return findWords(text).map((word) => {
    const inside = tokens.filter((token) => token.range.start >= word.start && token.range.end <= word.end);
    return {
      word: word.text,
      start: word.start,
      end: word.end,
      tokens: inside,
      unknown: inside.filter((token) => token.id === undefined).length,
    };
  });
}

export interface AnalysisStep {
  readonly surface: string;
  readonly turkishLower: string;
  readonly naiveLower: string;
  readonly stemmed: string;
  readonly folded: string;
}

/** Every intermediate form of each word, in the analyser's order (case → stem → fold). */
export function analysisSteps(text: string): AnalysisStep[] {
  return findWords(text).map((word) => {
    const turkishLower = applyCasing(word.text, 'turkish');
    const stemmed = stemTurkish(turkishLower);
    return {
      surface: word.text,
      turkishLower,
      naiveLower: applyCasing(word.text, 'naive'),
      stemmed,
      folded: foldDiacritics(stemmed),
    };
  });
}

/** Code points of a string, so "i̇" (i + U+0307) can be shown as two characters. */
export function codePoints(text: string): string[] {
  return Array.from(text).map((char) => `U+${char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`);
}

export interface AnalysisOptions {
  readonly casing: CasingMode;
  readonly foldDiacritics: boolean;
  readonly stemming: boolean;
}

/** All eight combinations of the two casings with folding and stemming on or off. */
export const ANALYSIS_VARIANTS: readonly AnalysisOptions[] = (['turkish', 'naive'] as const).flatMap((casing) =>
  [false, true].flatMap((stemming) => [false, true].map((fold) => ({ casing, stemming, foldDiacritics: fold }))),
);

export const STUDIED_TAGS: readonly QuestionTag[] = ['morphology', 'casing', 'diacritics'];

export interface TagOutcome {
  readonly tag: QuestionTag;
  /** Evidence spans of questions with this tag, and how many were found. */
  readonly spans: number;
  readonly found: number;
}

export interface VariantResult {
  readonly options: AnalysisOptions;
  readonly report: EvaluationReport;
  readonly vocabularySize: number | null;
  readonly found: number;
  readonly spans: number;
  readonly tags: readonly TagOutcome[];
}

function tagOutcomes(report: EvaluationReport): TagOutcome[] {
  return STUDIED_TAGS.map((tag) => {
    let spans = 0;
    let found = 0;
    for (const trace of report.questions) {
      if (!trace.question.answerable || !trace.question.tags.includes(tag)) continue;
      for (const diagnosis of trace.evaluation.output.diagnoses) {
        spans += 1;
        if (diagnosis.code === 'found') found += 1;
      }
    }
    return { tag, spans, found };
  });
}

/**
 * Runs the full evaluation once per analysis variant with everything else
 * fixed (the given chunker, default BM25 k1 and b, default k and thresholds).
 */
export function normalizationStudy(chunker: ComponentChoice): VariantResult[] {
  return ANALYSIS_VARIANTS.map((options) => {
    const config = resolveConfig(REGISTRIES, { chunker, retriever: { id: 'bm25', params: { ...options } } });
    const report = getReport(config);
    const answerableSpans = report.questions.reduce(
      (sum, trace) => sum + (trace.question.answerable ? trace.question.evidence.length : 0),
      0,
    );
    return {
      options,
      report,
      vocabularySize: report.corpus.indexing.output.stats?.vocabularySize ?? null,
      found: report.diagnosisCounts.found,
      spans: answerableSpans,
      tags: tagOutcomes(report),
    };
  });
}

/** Questions whose diagnoses differ between two variants. */
export function changedQuestionIds(a: EvaluationReport, b: EvaluationReport): string[] {
  return a.questions.flatMap((trace, index) => {
    const other = b.questions[index]!;
    const codes = (t: typeof trace) => t.evaluation.output.diagnoses.map((d) => d.code).join();
    return codes(trace) === codes(other) ? [] : [trace.question.id];
  });
}

export interface CasingQuestionRow {
  readonly questionId: string;
  readonly question: string;
  /** Query terms that come out differently under naive lower-casing. */
  readonly differing: readonly { readonly turkish: string; readonly naive: string }[];
  readonly terms: number;
  readonly turkishCodes: readonly string[];
  readonly naiveCodes: readonly string[];
}

/**
 * For the questions tagged "casing": which of their terms naive
 * lower-casing changes, and whether that changes the diagnosis. The two
 * reports must differ only in the casing option.
 */
export function casingQuestions(turkish: EvaluationReport, naive: EvaluationReport): CasingQuestionRow[] {
  return turkish.questions.flatMap((trace, index) => {
    if (!trace.question.tags.includes('casing')) return [];
    const words = findWords(trace.question.question);
    const differing = words
      .map((word) => ({ turkish: applyCasing(word.text, 'turkish'), naive: applyCasing(word.text, 'naive') }))
      .filter((pair) => pair.turkish !== pair.naive);
    const codes = (report: EvaluationReport) => report.questions[index]!.evaluation.output.diagnoses.map((d) => d.code);
    return [
      {
        questionId: trace.question.id,
        question: trace.question.question,
        differing,
        terms: words.length,
        turkishCodes: codes(turkish),
        naiveCodes: codes(naive),
      },
    ];
  });
}
