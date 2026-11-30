import { m } from 'motion/react';
import type { ReactNode } from 'react';
import { EASE } from '../ui/motion/tokens';

/** Page title. The id is referenced by <main aria-labelledby>. */
export function PageHeader({ title, lead }: { title: string; lead?: ReactNode }) {
  return (
    <header className="space-y-4">
      <h1 id="page-title" className="mk-rise text-3xl font-semibold tracking-tight">
        {title}
      </h1>
      <span aria-hidden="true" className="mk-gradient-line mk-grow block h-1 w-20 origin-left rounded-full" />
      {lead ? <p className="mk-rise mk-rise-late text-lg text-ink-muted">{lead}</p> : null}
    </header>
  );
}

export function PageSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <m.section
      aria-labelledby={id}
      className="space-y-4"
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.5, ease: [...EASE.standard] }}
    >
      <h2 id={id} className="flex items-center gap-2.5 text-xl font-semibold">
        <m.span
          aria-hidden="true"
          className="h-5 w-1 shrink-0 origin-top rounded-full bg-linear-to-b from-accent to-iris"
          initial={{ scaleY: 0 }}
          whileInView={{ scaleY: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45, ease: [...EASE.standard], delay: 0.15 }}
        />
        {title}
      </h2>
      {children}
    </m.section>
  );
}
