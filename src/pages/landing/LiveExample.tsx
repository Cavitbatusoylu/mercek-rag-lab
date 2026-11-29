import { useMemo } from 'react';
import { describeChunk } from '../../core/pipeline/format';
import type { ScoredChunk } from '../../core/types';
import { DIAGNOSIS_COPY } from '../../lab/copy';
import { formatDuration, formatMetric } from '../../lab/format';
import { getQuestionTrace, getReport, REGISTRIES, STRUCTURAL_CONFIG } from '../../lab/runs';
import { SOURCES } from '../../data/sources';
import { formatHash } from '../../lib/router/hash';
import { ImplementationBadge } from '../../ui/ImplementationBadge';

/**
 * The landing page's example is not a picture: it runs the real pipeline on
 * one evaluation question when the page loads and shows what came out.
 * Loaded lazily so the first paint does not wait for the lab code.
 */

export const EXAMPLE_QUESTION_ID = 'q19';
const EXCERPT_CONTEXT = 90;
const SHOWN_RESULTS = 3;

const TONE_CLASS = {
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
} as const;

interface Excerpt {
  readonly before: string;
  readonly marked: string;
  readonly after: string;
  readonly clippedStart: boolean;
  readonly clippedEnd: boolean;
}

/** The part of the chunk around the evidence span, with the span itself marked. */
function excerpt(result: ScoredChunk, evidence: { sourceId: string; start: number; end: number }): Excerpt | null {
  const { chunk } = result;
  const { range, sourceId } = chunk.metadata;
  if (sourceId !== evidence.sourceId) return null;
  const start = Math.max(evidence.start, range.start) - range.start;
  const end = Math.min(evidence.end, range.end) - range.start;
  if (end <= start) return null;
  const from = Math.max(0, start - EXCERPT_CONTEXT);
  const to = Math.min(chunk.text.length, end + EXCERPT_CONTEXT);
  return {
    before: chunk.text.slice(from, start),
    marked: chunk.text.slice(start, end),
    after: chunk.text.slice(end, to),
    clippedStart: from > 0,
    clippedEnd: to < chunk.text.length,
  };
}

export function LiveExample() {
  const trace = useMemo(() => getQuestionTrace(STRUCTURAL_CONFIG, EXAMPLE_QUESTION_ID), []);
  const { question } = trace;
  const presented = trace.ranking.output.presented;
  const top = presented[0];
  const evidence = question.evidence[0];
  const shown = top && evidence ? excerpt(top, evidence) : null;
  const maxScore = top?.score ?? 1;
  const diagnosis = trace.evaluation.output.diagnoses[0];
  const terms = trace.retrieval.output.queryTerms ?? [];
  const duration =
    trace.retrieval.durationMs + trace.ranking.durationMs + trace.evaluation.durationMs;

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <p className="text-xs font-semibold text-ink-muted">Soru · değerlendirme setinden {question.id}</p>
        <p className="text-lg font-medium">{question.question}</p>
        <ul aria-label="BM25’in gördüğü sorgu terimleri" className="flex flex-wrap gap-1.5">
          {terms.map((term, index) => (
            <li key={`${term}-${index}`} className="rounded-sm bg-sunken px-1.5 py-0.5 font-mono text-xs">
              {term}
            </li>
          ))}
        </ul>
        <p className="text-xs text-ink-muted">
          Büyük harfle yazılmış soru Türkçe kurallarla küçültüldü (İ → i, I → ı). Yukarıdakiler BM25’in
          dizinde aradığı terimlerdir.
        </p>
      </div>

      <ol aria-label="Sunulan ilk sonuçlar" className="space-y-2">
        {presented.slice(0, SHOWN_RESULTS).map((result) => (
          <li key={result.chunk.id} className="grid grid-cols-[1.5rem_1fr_auto] items-center gap-2 text-sm">
            <span className="font-mono text-xs text-ink-muted">#{result.rank}</span>
            <span className="min-w-0">
              <span className="block truncate">{describeChunk(result.chunk)}</span>
              <span aria-hidden="true" className="mt-1 block h-1.5 rounded-full bg-sunken">
                <span
                  className="block h-full rounded-full bg-accent"
                  style={{ width: `${Math.max(4, (result.score / maxScore) * 100)}%` }}
                />
              </span>
            </span>
            <span className="font-mono text-xs tabular-nums">{formatMetric(result.score)}</span>
          </li>
        ))}
      </ol>

      {shown && (
        <figure className="space-y-2">
          <figcaption className="text-xs font-semibold text-ink-muted">1. sonuçtaki kanıt aralığı</figcaption>
          <blockquote className="rounded-md border border-line bg-canvas p-3 text-sm leading-relaxed">
            {shown.clippedStart && '… '}
            {shown.before}
            <mark className="mk-range">{shown.marked}</mark>
            {shown.after}
            {shown.clippedEnd && ' …'}
          </blockquote>
        </figure>
      )}

      <dl className="grid grid-cols-3 gap-2 text-center">
        {trace.evaluation.output.metrics.map((metric) => (
          <div key={metric.evaluator.id} className="rounded-md border border-line px-2 py-2">
            <dt className="text-xs text-ink-muted">{metric.evaluator.label}</dt>
            <dd className="font-mono text-base font-medium tabular-nums">{formatMetric(metric.value)}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-xs text-ink-muted">
        <span className="flex flex-wrap items-center gap-2">
          {diagnosis && (
            <span className={'rounded-sm px-1.5 py-px font-medium ' + TONE_CLASS[DIAGNOSIS_COPY[diagnosis.code].tone]}>
              Teşhis: {DIAGNOSIS_COPY[diagnosis.code].label}
            </span>
          )}
          <ImplementationBadge kind="real" />
          <span>BM25 · {formatDuration(duration)}</span>
        </span>
        <a
          href={formatHash('/lab/pipeline', { q: question.id, ch: 'structural', stage: 'retrieval' })}
          className="rounded-sm font-medium text-accent underline decoration-1 underline-offset-2 hover:decoration-2"
        >
          Laboratuvarda aç
        </a>
      </div>
    </div>
  );
}

/** Counts read from the bundled data, so the landing page never states a number by hand. */
export function CorpusFacts() {
  const facts = useMemo(() => {
    const report = getReport(STRUCTURAL_CONFIG);
    const answerable = report.questions.filter((trace) => trace.question.answerable);
    return [
      { value: SOURCES.length, label: 'özgün Türkçe kaynak', note: 'düz metin, Markdown, CSV' },
      { value: report.questions.length, label: 'soruluk değerlendirme seti', note: `${report.questions.length - answerable.length} sorunun cevabı kaynaklarda yok` },
      {
        value: answerable.reduce((sum, trace) => sum + trace.question.evidence.length, 0),
        label: 'karakter düzeyinde kanıt aralığı',
        note: 'alıntılardan hesaplanır, testle doğrulanır',
      },
      { value: REGISTRIES.diagnosisRules.list().length, label: 'kural tabanlı teşhis kuralı', note: 'dil modeli kullanılmaz' },
    ];
  }, []);
  return (
    <dl className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
      {facts.map((fact) => (
        <div key={fact.label} className="flex flex-col-reverse gap-1 bg-raised px-5 py-5">
          <dt>
            <span className="block text-sm font-medium">{fact.label}</span>
            <span className="block text-xs text-ink-muted">{fact.note}</span>
          </dt>
          <dd className="font-mono text-3xl font-medium tracking-tight text-accent tabular-nums">{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}
