import { useId, useState } from 'react';
import type { PipelineStageId } from '../../core/types';
import { readStorage, STORAGE_KEYS, writeStorage } from '../../lib/storage';
import { Collapse } from '../../ui/motion/kit';
import { STAGE_GUIDES } from '../stageGuides';

/** Whether the guides are shown is a per-browser convenience; without storage they start open. */
function readOpen(): boolean {
  return readStorage(STORAGE_KEYS.guides) !== 'closed';
}

/**
 * A plain-language card above a lab stage: an everyday comparison, why the
 * stage matters and a few things to try. It can be folded away; the choice
 * applies to every stage. `tips` is off where the suggestions (which name
 * the lab's sample questions and settings panel) would not fit.
 */
export function StageGuideCard({ stage, tips = true }: { stage: PipelineStageId; tips?: boolean }) {
  const guide = STAGE_GUIDES[stage];
  const [open, setOpen] = useState(readOpen);
  const contentId = useId();
  if (!guide) return null;

  const toggle = () => {
    const next = !open;
    setOpen(next);
    writeStorage(STORAGE_KEYS.guides, next ? 'open' : 'closed');
  };

  return (
    <div className="rounded-lg border border-line bg-honey-soft/60 text-ink">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={toggle}
        className="flex w-full items-center justify-between gap-3 rounded-lg px-4 py-3 text-left text-sm font-semibold"
      >
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="grid size-6 place-items-center rounded-full bg-honey text-xs font-bold text-canvas">
            ?
          </span>
          Basitçe anlat
        </span>
        <span aria-hidden="true" className={'text-ink-muted transition-transform duration-200 ' + (open ? 'rotate-180' : '')}>
          ▾
        </span>
      </button>
      <Collapse open={open} id={contentId}>
        <div className="space-y-3 px-4 pb-4 text-sm">
          <p className="text-base leading-relaxed">{guide.simply}</p>
          <p>
            <strong className="font-semibold">Neden önemli? </strong>
            {guide.why}
          </p>
          {tips && (
          <div className="space-y-1.5">
            <p className="font-semibold">Hemen dene</p>
            <ul className="space-y-1">
              {guide.tryThis.map((item) => (
                <li key={item} className="flex gap-2">
                  <span aria-hidden="true" className="select-none text-honey">
                    →
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          )}
        </div>
      </Collapse>
    </div>
  );
}
