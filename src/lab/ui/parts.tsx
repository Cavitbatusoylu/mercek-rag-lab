import { createContext, useContext, type ReactNode } from 'react';
import { useShell } from '../../app/shellContext';
import { describeChunk } from '../../core/pipeline/format';
import type { ComponentRef } from '../../core/pipeline/trace';
import type { Chunk, DiagnosisCode, EvidenceSpan, PipelineStageId } from '../../core/types';
import { ImplementationBadge } from '../../ui/ImplementationBadge';
import { DIAGNOSIS_COPY, type Tone } from '../copy';
import { formatDuration } from '../format';
import { markSource, revealSourceMark } from '../sourceMark';
import { StageGuideCard } from './StageGuideCard';

const TONE_CLASS: Record<Tone, string> = {
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
};

/** Shape carries the meaning too (check, exclamation, cross), not only colour. */
function ToneIcon({ tone }: { tone: Tone }) {
  return (
    <svg viewBox="0 0 12 12" className="size-3 shrink-0" aria-hidden="true" focusable="false">
      {tone === 'success' && <path d="M2.5 6.2 5 8.5l4.5-5" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />}
      {tone === 'warning' && (
        <>
          <path d="M6 2.2v4.6" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" />
          <circle cx="6" cy="9.4" r="0.95" fill="currentColor" />
        </>
      )}
      {tone === 'danger' && <path d="m3 3 6 6M9 3 3 9" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" />}
    </svg>
  );
}

export function ToneBadge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-sm px-1.5 py-px text-xs font-medium ${TONE_CLASS[tone]}`}>
      <ToneIcon tone={tone} />
      {children}
    </span>
  );
}

export function DiagnosisBadge({ code }: { code: DiagnosisCode }) {
  const { label, tone } = DIAGNOSIS_COPY[code];
  return <ToneBadge tone={tone}>{label}</ToneBadge>;
}

/** Relevance of a result to the question's evidence, judged with the coverage rule. */
export function RelevanceBadge({ gain }: { gain: number }) {
  return gain > 0 ? (
    <span className={`inline-flex items-center gap-1 rounded-sm px-1.5 py-px text-xs font-medium ${TONE_CLASS.success}`}>
      <ToneIcon tone="success" />
      İlgili
    </span>
  ) : (
    <span className="inline-flex items-center rounded-sm border border-line px-1.5 py-px text-xs text-ink-muted">İlgisiz</span>
  );
}

/**
 * Set where the stage title is already shown around the view (the project
 * workspace's stage list); the view's own title is then kept for screen
 * readers only.
 */
export const StageTitleShown = createContext(false);

/** Which component ran a stage, how it is implemented and how long it took. */
export function StageHeader({
  title,
  component,
  durationMs,
  stage,
  children,
}: {
  title: string;
  component: ComponentRef | null;
  durationMs: number | null;
  /** Shows the plain-language guide for this stage above the technical description. */
  stage?: PipelineStageId;
  children?: ReactNode;
}) {
  const titleShown = useContext(StageTitleShown);
  return (
    <header className="space-y-2">
      <h2 className={titleShown ? 'sr-only' : 'text-xl font-semibold'}>{title}</h2>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-ink-muted">
        {component ? (
          <span className="inline-flex flex-wrap items-center gap-2">
            <span className="text-ink">{component.label}</span>
            <ImplementationBadge kind={component.implementation} />
          </span>
        ) : (
          <span>Boru hattının kendi mantığı</span>
        )}
        {durationMs !== null && <span>Ölçülen süre: {formatDuration(durationMs)}</span>}
      </div>
      {stage ? <StageGuideCard stage={stage} tips={!titleShown} /> : null}
      {children ? <div className="space-y-3 text-ink-muted">{children}</div> : null}
    </header>
  );
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

export function StatList({ children }: { children: ReactNode }) {
  return <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">{children}</dl>;
}

/** Marks a range in the source viewer and moves there. */
export function useRevealRange() {
  const shell = useShell();
  return (sourceId: string, range: { start: number; end: number }, label: string) => {
    markSource({ sourceId, range: { start: range.start, end: range.end }, label });
    shell.leaveInspector({ focus: revealSourceMark });
  };
}

export function RevealChunkButton({ chunk, label = 'Kaynakta göster' }: { chunk: Chunk; label?: string }) {
  const reveal = useRevealRange();
  return (
    <button
      type="button"
      onClick={() => reveal(chunk.metadata.sourceId, chunk.metadata.range, `Parça ${chunk.id} (${describeChunk(chunk)})`)}
      className="shrink-0 rounded-sm text-sm font-medium text-accent underline decoration-1 underline-offset-2 hover:decoration-2"
    >
      {label}
    </button>
  );
}

export function RevealEvidenceButton({ span, index, children }: { span: EvidenceSpan; index: number; children: ReactNode }) {
  const reveal = useRevealRange();
  return (
    <button
      type="button"
      onClick={() => reveal(span.sourceId, span, `${index + 1}. kanıt`)}
      className="block w-full rounded-md text-left hover:bg-sunken"
    >
      {children}
    </button>
  );
}

/** Wraps wide tables so they scroll inside their box instead of widening the page. */
export function TableScroll({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className="relative overflow-x-auto rounded-md border border-line">
      {children}
    </div>
  );
}

export const TH = 'px-3 py-2 text-left text-xs font-semibold text-ink-muted whitespace-nowrap';
export const TD = 'px-3 py-2 align-top';
