import { analyze, type AnalyzerOptions } from '../../core/text/analyze';
import type { CSSProperties, ReactNode } from 'react';

const STEP_TONE: Record<1 | 2 | 3, string> = {
  1: 'bg-sky-soft text-sky',
  2: 'bg-iris-soft text-iris',
  3: 'bg-honey-soft text-honey',
};

/** Title of one of the three workspace columns. */
export function ColumnHeading({ step, title, lead, id }: { step: 1 | 2 | 3; title: string; lead: string; id?: string }) {
  return (
    <header className="space-y-1.5">
      <h2 id={id} className="flex items-center gap-2.5 text-lg font-semibold">
        <span aria-hidden="true" className={'grid size-6 place-items-center rounded-full text-xs font-bold ' + STEP_TONE[step]}>
          {step}
        </span>
        {title}
      </h2>
      <p className="text-sm text-ink-muted">{lead}</p>
    </header>
  );
}

export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/**
 * Marks the words of `text` whose analysed form is one of the query terms.
 * Uses the retriever's own analysis, so a mark means a real BM25 match.
 */
export function HighlightTerms({ text, terms, options }: { text: string; terms: ReadonlySet<string>; options: AnalyzerOptions }) {
  if (terms.size === 0) return <>{text}</>;
  const pieces: ReactNode[] = [];
  let cursor = 0;
  let count = 0;
  for (const word of analyze(text, options)) {
    if (!terms.has(word.term)) continue;
    if (word.start > cursor) pieces.push(text.slice(cursor, word.start));
    pieces.push(
      <mark key={word.start} className="mk-mark-in rounded-xs px-0.5 text-ink" style={{ '--mk-i': Math.min(count++, 12) } as CSSProperties}>
        {text.slice(word.start, word.end)}
      </mark>,
    );
    cursor = word.end;
  }
  pieces.push(text.slice(cursor));
  return <>{pieces}</>;
}
