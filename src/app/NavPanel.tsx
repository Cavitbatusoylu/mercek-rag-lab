import { m } from 'motion/react';
import { lessonProgress, useProgress } from '../learn/progress';
import { formatHash } from '../lib/router/hash';
import { NAVIGATION } from './navigation';

interface NavPanelProps {
  currentPath: string;
  /** Called after a link is activated (closes the mobile drawer). */
  onNavigate?: () => void;
}

/** Each group carries one of the spectrum hues, as a small marker only. */
const GROUP_DOT: Record<string, string> = {
  start: 'bg-accent',
  lessons: 'bg-iris',
  lab: 'bg-honey',
  project: 'bg-sky',
};

export function NavPanel({ currentPath, onNavigate }: NavPanelProps) {
  const { state: progress } = useProgress();
  return (
    <nav aria-label="Ana gezinme" className="flex min-h-full flex-col">
      <div className="flex-1 space-y-6 px-3 py-5">
        {NAVIGATION.map((group) => (
          <section key={group.id} aria-labelledby={`nav-group-${group.id}`}>
            <h2 id={`nav-group-${group.id}`} className="flex items-center gap-2 px-2 pb-1.5 text-xs font-semibold text-ink-muted">
              <span aria-hidden="true" className={'size-1.5 rounded-full ' + (GROUP_DOT[group.id] ?? 'bg-line-strong')} />
              {group.label}
            </h2>
            <ul className="space-y-px">
              {group.items.map((item) => {
                if (item.status === 'planned') {
                  return (
                    <li
                      key={item.id}
                      className="flex items-baseline justify-between gap-2 px-2 py-1.5 text-sm text-ink-muted"
                    >
                      <span>{item.label}</span>
                      <span className="shrink-0 text-xs">hazırlanıyor</span>
                    </li>
                  );
                }
                const active = item.path === currentPath;
                const completed = item.lessonId !== undefined && lessonProgress(progress, item.lessonId).completed;
                return (
                  <li key={item.id}>
                    <a
                      href={formatHash(item.path)}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      className={
                        'relative block rounded-md px-2 py-1.5 text-sm transition-colors duration-(--mk-duration-fast) ' +
                        (active ? 'font-medium text-ink' : 'text-ink hover:bg-sunken')
                      }
                    >
                      {active && (
                        <m.span
                          layoutId={onNavigate ? 'nav-active-drawer' : 'nav-active'}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-md bg-accent-soft before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full before:bg-accent"
                          transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                        />
                      )}
                      <span className="relative flex items-baseline justify-between gap-2">
                        <span>{item.label}</span>
                        {completed && <span className="shrink-0 text-xs text-success">tamamlandı</span>}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <p className="border-t border-line px-5 py-4 text-xs text-ink-muted">
        Hesap ya da sunucu yok. Tercihlerin ve ders ilerlemen yalnızca bu tarayıcıda
        (localStorage) saklanır.
      </p>
    </nav>
  );
}
