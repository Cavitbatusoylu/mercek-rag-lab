import { useEffect, useMemo, useState } from 'react';
import { computeLineStarts, lineAt } from '../../core/loaders/lines';
import type { CharRange, SourceDocument } from '../../core/types';
import { SOURCES } from '../../data/sources';
import { Button } from '../../ui/Button';
import { formatInteger } from '../format';
import { clearSourceMark, revealSourceMark, SOURCE_MARK_ELEMENT_ID, useSourceMark } from '../sourceMark';

const TYPE_LABEL: Record<SourceDocument['type'], string> = { text: 'Düz metin', markdown: 'Markdown', csv: 'CSV tablosu' };

interface Line {
  readonly number: number;
  readonly start: number;
  readonly end: number;
}

function linesOf(text: string, starts: readonly number[]): Line[] {
  const textEnd = text.endsWith('\n') ? text.length - 1 : text.length;
  return starts.map((start, index) => {
    const next = starts[index + 1];
    return { number: index + 1, start, end: next === undefined ? textEnd : next - 1 };
  });
}

/** A line split into the text before, inside and after the marked range. */
function LineText({
  text,
  line,
  mark,
  first,
  nonce,
}: {
  text: string;
  line: Line;
  mark: CharRange | null;
  first: boolean;
  nonce: number;
}) {
  const content = text.slice(line.start, line.end);
  if (!mark || mark.end <= line.start || mark.start >= line.end) return <>{content || ' '}</>;
  const from = Math.max(mark.start, line.start) - line.start;
  const to = Math.min(mark.end, line.end) - line.start;
  const inside = content.slice(from, to);
  return (
    <>
      {content.slice(0, from)}
      <mark
        key={nonce}
        className="mk-range mk-range-reveal"
        {...(first ? { id: SOURCE_MARK_ELEMENT_ID, tabIndex: -1, 'aria-label': `İşaretli aralığın başı: ${inside}` } : {})}
      >
        {inside || ' '}
      </mark>
      {content.slice(to)}
    </>
  );
}

/**
 * The original source text with line numbers. A range chosen anywhere in
 * the lab (evidence, a chunk, a result) is marked here and scrolled into
 * view; offsets index the same canonical text the pipeline used.
 */
export function SourceViewer({
  sources = SOURCES,
  showHeading = true,
}: {
  /** Documents to show; the bundled samples by default. Must not be empty. */
  sources?: readonly SourceDocument[];
  showHeading?: boolean;
} = {}) {
  const mark = useSourceMark();
  const [chosenId, setChosenId] = useState(sources[0]!.id);
  const activeId = mark?.sourceId ?? chosenId;
  const source = sources.find((candidate) => candidate.id === activeId) ?? sources[0]!;
  const lineStarts = useMemo(() => computeLineStarts(source.text), [source.text]);
  const lines = useMemo(() => linesOf(source.text, lineStarts), [source.text, lineStarts]);
  const range = mark && mark.sourceId === source.id ? mark.range : null;

  useEffect(() => {
    if (!mark) return;
    // Stay on this source after the mark is cleared, instead of jumping back.
    setChosenId(mark.sourceId);
    revealSourceMark();
  }, [mark]);

  const choose = (id: string) => {
    clearSourceMark();
    setChosenId(id);
  };

  // The first line that actually renders part of the range (a range could start on a newline).
  const firstMarkedLine = range
    ? (lines.find((line) => range.start < line.end && range.end > line.start)?.number ?? lineAt(lineStarts, range.start))
    : null;
  const lastMarkedLine = range ? lineAt(lineStarts, Math.max(range.start, range.end - 1)) : null;

  return (
    <section aria-labelledby="source-viewer-title" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="source-viewer-title" className={showHeading ? 'text-xl font-semibold' : 'sr-only'}>
          Kaynak metin
        </h2>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Kaynak seç">
          {sources.map((candidate) => (
            <Button
              key={candidate.id}
              size="sm"
              variant={candidate.id === source.id ? 'primary' : 'ghost'}
              aria-pressed={candidate.id === source.id}
              onClick={() => choose(candidate.id)}
            >
              {sources === SOURCES ? TYPE_LABEL[candidate.type] : candidate.title}
            </Button>
          ))}
        </div>
      </div>

      <div className="space-y-1 text-sm">
        <p className="font-medium">{source.title}</p>
        <p className="text-ink-muted">
          {source.fileName}, {formatInteger(lines.length)} satır, {formatInteger(source.text.length)} karakter. {source.description}
        </p>
      </div>

      <div aria-live="polite" className="min-h-6 text-sm">
        {mark && range ? (
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span>
              İşaretli: <span className="font-medium">{mark.label}</span>, karakter {formatInteger(range.start)}–
              {formatInteger(range.end)}, satır {firstMarkedLine === lastMarkedLine ? firstMarkedLine : `${firstMarkedLine}–${lastMarkedLine}`}
            </span>
            <button type="button" onClick={clearSourceMark} className="rounded-sm text-accent underline underline-offset-2">
              İşareti kaldır
            </button>
          </p>
        ) : (
          <p className="text-ink-muted">Bir kanıta, parçaya ya da sonuca tıkladığında aralığı burada işaretlenir.</p>
        )}
      </div>

      <div
        role="region"
        aria-label={`${source.title} metni`}
        tabIndex={0}
        className="relative max-h-[32rem] overflow-auto rounded-md border border-line bg-raised"
      >
        <ol className={'py-3 text-sm leading-relaxed ' + (source.type === 'csv' ? 'font-mono text-[0.8125rem]' : '')}>
          {lines.map((line) => (
            <li key={line.number} className="flex gap-3 pr-4">
              <span aria-hidden="true" className="w-10 shrink-0 select-none text-right font-mono text-xs leading-[inherit] text-ink-muted tabular-nums">
                {line.number}
              </span>
              <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">
                <LineText text={source.text} line={line} mark={range} first={firstMarkedLine === line.number} nonce={mark?.nonce ?? 0} />
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
