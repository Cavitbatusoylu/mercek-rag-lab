import type { ReactNode } from 'react';

/** Page title. The id is referenced by <main aria-labelledby>. */
export function PageHeader({ title, lead }: { title: string; lead?: ReactNode }) {
  return (
    <header className="space-y-4">
      <h1 id="page-title" className="text-3xl font-semibold tracking-tight">
        {title}
      </h1>
      <span aria-hidden="true" className="mk-gradient-line mk-grow block h-1 w-20 origin-left rounded-full" />
      {lead ? <p className="text-lg text-ink-muted">{lead}</p> : null}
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
    <section aria-labelledby={id} className="space-y-4">
      <h2 id={id} className="flex items-center gap-2.5 text-xl font-semibold">
        <span aria-hidden="true" className="h-5 w-1 shrink-0 rounded-full bg-linear-to-b from-accent to-iris" />
        {title}
      </h2>
      {children}
    </section>
  );
}
