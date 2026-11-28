import type { ReactNode } from 'react';

/** Page title. The id is referenced by <main aria-labelledby>. */
export function PageHeader({ title, lead }: { title: string; lead?: ReactNode }) {
  return (
    <header className="space-y-4">
      <h1 id="page-title" className="text-3xl font-semibold tracking-tight">
        {title}
      </h1>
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
      <h2 id={id} className="text-xl font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}
