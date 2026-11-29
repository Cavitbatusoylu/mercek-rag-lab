import { m } from 'motion/react';
import { useMemo } from 'react';
import { describeChunk } from '../../core/pipeline/format';
import type { ScoredChunk } from '../../core/types';
import { DIAGNOSIS_COPY } from '../../lab/copy';
import { formatDuration, formatMetric } from '../../lab/format';
import { getQuestionTrace, getReport, REGISTRIES, STRUCTURAL_CONFIG } from '../../lab/runs';
import { SOURCES } from '../../data/sources';
import { formatHash } from '../../lib/router/hash';
import { ImplementationBadge } from '../../ui/ImplementationBadge';
import { CountUp, Reveal } from '../../ui/motion/Reveal';
import { EASE } from '../../ui/motion/tokens';
import { HUES, type Hue } from './hues';

/**
 * The landing page's example is not a picture: it runs the real pipeline on
 * one evaluation question when the page loads and shows what came out.
 * Loaded lazily so the first paint does not wait for the lab code.
 */

export const EXAMPLE_QUESTION_ID = 'q19';
const EXCERPT_CONTEXT = 90;
const SHOWN_RESULTS = 3;
const METRIC_HUES: readonly Hue[] = ['accent', 'iris', 'honey'];
const FACT_HUES: readonly Hue[] = ['sky', 'accent', 'iris', 'honey'];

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
            <m.li
              key={`${term}-${index}`}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.15 + index * 0.06, duration: 0.3, ease: [...EASE.standard] }}
              className="rounded-md bg-iris-soft px-2 py-0.5 font-mono text-xs font-medium text-iris"
            >
              {term}
            </m.li>
          ))}
        </ul>
        <p className="text-xs text-ink-muted">
          Büyük harfle yazılmış soru Türkçe kurallarla küçültüldü (İ → i, I → ı). Yukarıdakiler BM25’in
          dizinde aradığı terimlerdir.
        </p>
      </div>

      <ol aria-label="Sunulan ilk sonuçlar" className="space-y-2">
        {presented.slice(0, SHOWN_RESULTS).map((result, index) => (
          <li key={result.chunk.id} className="grid grid-cols-[1.5rem_1fr_auto] items-center gap-3 text-sm">
            <span className={'grid size-6 place-items-center rounded-full font-mono text-xs font-semibold ' + (index === 0 ? 'bg-accent text-on-accent' : 'bg-sunken text-ink-muted')}>
              {result.rank}
            </span>
            <span className="min-w-0">
              <span className="block truncate">{describeChunk(result.chunk)}</span>
              <span aria-hidden="true" className="mt-1 block h-1.5 rounded-full bg-sunken">
                <m.span
                  className={'block h-full rounded-full ' + (index === 0 ? 'mk-gradient-line' : 'bg-accent/60')}
                  initial={{ width: '0%' }}
                  animate={{ width: `${Math.max(4, (result.score / maxScore) * 100)}%` }}
                  transition={{ delay: 0.45 + index * 0.12, duration: 0.9, ease: [...EASE.standard] }}
                />
              </span>
            </span>
            <CountUp value={result.score} format={formatMetric} className="font-mono text-xs font-medium tabular-nums" />
          </li>
        ))}
      </ol>

      {shown && (
        <figure className="space-y-2">
          <figcaption className="text-xs font-semibold text-ink-muted">1. sonuçtaki kanıt aralığı</figcaption>
          <blockquote className="rounded-md border border-line border-l-4 border-l-accent bg-canvas p-3 text-sm leading-relaxed">
            {shown.clippedStart && '… '}
            {shown.before}
            <mark className="mk-range">{shown.marked}</mark>
            {shown.after}
            {shown.clippedEnd && ' …'}
          </blockquote>
        </figure>
      )}

      <dl className="grid grid-cols-3 gap-2 text-center">
        {trace.evaluation.output.metrics.map((metric, index) => {
          const hue = HUES[METRIC_HUES[index % METRIC_HUES.length]!];
          return (
            <div key={metric.evaluator.id} className={'rounded-md px-2 py-2.5 ' + hue.soft}>
              <dt className={'text-xs font-medium ' + hue.text}>{metric.evaluator.label}</dt>
              <dd className="font-mono text-lg font-semibold tabular-nums">
                {metric.value === null ? formatMetric(null) : <CountUp value={metric.value} format={formatMetric} />}
              </dd>
            </div>
          );
        })}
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
      { value: SOURCES.length, label: 'özgün Türkçe kaynak', note: 'düz metin, Markdown, CSV', icon: 'M7 4h7l4 4v12H7zM14 4v4h4M9.5 12h6M9.5 15.5h6' },
      { value: report.questions.length, label: 'soruluk değerlendirme seti', note: `${report.questions.length - answerable.length} sorunun cevabı kaynaklarda yok`, icon: 'M9.2 9a3 3 0 1 1 4.3 2.7c-.9.4-1.5 1.2-1.5 2.1v.4M12 17.5h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z' },
      {
        value: answerable.reduce((sum, trace) => sum + trace.question.evidence.length, 0),
        label: 'karakter düzeyinde kanıt aralığı',
        note: 'alıntılardan hesaplanır, testle doğrulanır',
        icon: 'M5 7h14M5 12h9M5 17h11M15 10.5h5v3h-5z',
      },
      { value: REGISTRIES.diagnosisRules.list().length, label: 'kural tabanlı teşhis kuralı', note: 'dil modeli kullanılmaz', icon: 'M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6zM9 12l2 2 4-4' },
    ];
  }, []);
  return (
    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {facts.map((fact, index) => {
        const hue = HUES[FACT_HUES[index % FACT_HUES.length]!];
        return (
          <Reveal
            key={fact.label}
            delay={index * 0.08}
            className={'flex h-full flex-col-reverse justify-end gap-2 rounded-lg border border-t-4 border-line bg-raised p-6 shadow-card ' + hue.topBorder}
          >
              <dt>
                <span className="block font-medium">{fact.label}</span>
                <span className="block text-sm text-ink-muted">{fact.note}</span>
              </dt>
              <dd className="flex items-center justify-between">
                <CountUp value={fact.value} className={'font-mono text-5xl font-semibold tracking-tight tabular-nums ' + hue.text} />
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={'size-10 rounded-lg p-2 ' + hue.soft + ' ' + hue.text} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
                  <path d={fact.icon} />
                </svg>
              </dd>
          </Reveal>
        );
      })}
    </dl>
  );
}
