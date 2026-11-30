import { m } from 'motion/react';
import { Flash } from '../../ui/motion/kit';
import { useRef, type KeyboardEvent } from 'react';
import type { QueryTrace, QuestionTrace } from '../../core/pipeline/trace';
import { DIAGNOSIS_COPY, STAGE_LABEL } from '../copy';
import { formatInteger } from '../format';
import { LAB_STAGES, type LabStage } from '../labState';

export const stageTabId = (stage: LabStage) => `lab-stage-tab-${stage}`;
export const STAGE_PANEL_ID = 'lab-stage-panel';

/** One line per stage, computed from the trace: what this stage produced. */
export function stageSummary(stage: LabStage, trace: QueryTrace, questionTrace: QuestionTrace | null): string {
  switch (stage) {
    case 'loading':
      return `${trace.corpus.loading.output.documents.length} belge`;
    case 'chunking':
      return `${formatInteger(trace.corpus.chunking.output.chunks.length)} parça`;
    case 'retrieval':
      return `${formatInteger(trace.retrieval.output.candidates.length)} aday`;
    case 'ranking':
      return trace.ranking.output.abstained ? 'Yeterli bilgi yok' : `${trace.ranking.output.presented.length} sonuç sunuldu`;
    case 'generation': {
      const answer = trace.generation.output;
      return answer.abstained ? 'Yeterli bilgi yok' : `${answer.sentences.length} cümlelik cevap`;
    }
    case 'evaluation': {
      if (!questionTrace) return 'Kanıt bilinmiyor';
      const diagnoses = questionTrace.evaluation.output.diagnoses;
      if (!questionTrace.question.answerable) return diagnoses[0] ? DIAGNOSIS_COPY[diagnoses[0].code].label : '—';
      const found = diagnoses.filter((d) => d.code === 'found').length;
      return `Bulunan kanıt: ${found}/${diagnoses.length}`;
    }
  }
}

interface StageRailProps {
  stage: LabStage;
  onChange: (stage: LabStage) => void;
  trace: QueryTrace;
  questionTrace: QuestionTrace | null;
}

/**
 * The pipeline as a row of tabs, in execution order. Arrow keys move
 * between stages (WAI-ARIA tabs pattern with automatic activation).
 */
export function StageRail({ stage, onChange, trace, questionTrace }: StageRailProps) {
  const tabs = useRef<Partial<Record<LabStage, HTMLButtonElement | null>>>({});

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Alt+Arrow is browser history; leave every modified key alone.
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const index = LAB_STAGES.indexOf(stage);
    const target =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? LAB_STAGES[(index + 1) % LAB_STAGES.length]
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? LAB_STAGES[(index - 1 + LAB_STAGES.length) % LAB_STAGES.length]
          : event.key === 'Home'
            ? LAB_STAGES[0]
            : event.key === 'End'
              ? LAB_STAGES[LAB_STAGES.length - 1]
              : undefined;
    if (!target) return;
    event.preventDefault();
    onChange(target);
    tabs.current[target]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="Boru hattı aşamaları"
      onKeyDown={onKeyDown}
      className="relative grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3 lg:grid-cols-6"
    >
      {LAB_STAGES.map((candidate, index) => {
        const selected = candidate === stage;
        return (
          <button
            key={candidate}
            ref={(element) => {
              tabs.current[candidate] = element;
            }}
            id={stageTabId(candidate)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={STAGE_PANEL_ID}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(candidate)}
            className={
              'relative flex items-baseline gap-3 px-3 py-2.5 text-left sm:flex-col sm:gap-0.5 sm:py-3 ' +
              (selected ? 'bg-accent-soft' : 'bg-surface hover:bg-sunken')
            }
          >
            {selected && (
              <m.span
                layoutId="stage-rail-indicator"
                aria-hidden="true"
                className="mk-gradient-line absolute inset-x-0 bottom-0 h-1"
                transition={{ type: 'spring', stiffness: 500, damping: 40 }}
              />
            )}
            <span
              className={
                'grid size-5 place-items-center rounded-full font-mono text-[0.6875rem] font-semibold transition-colors duration-(--mk-duration-base) ' +
                (selected ? 'bg-accent text-on-accent' : 'bg-sunken text-ink-muted')
              }
            >
              {index + 1}
            </span>
            <span className={'text-sm ' + (selected ? 'font-semibold text-ink' : 'font-medium text-ink')}>
              {STAGE_LABEL[candidate]}
            </span>
            <span className="ml-auto text-xs text-ink-muted tabular-nums sm:ml-0">
              <Flash value={stageSummary(candidate, trace, questionTrace)} />
            </span>
          </button>
        );
      })}
    </div>
  );
}
