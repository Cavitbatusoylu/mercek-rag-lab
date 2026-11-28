import type { ImplementationKind } from '../core/types';

export type { ImplementationKind };

/**
 * Every component in the lab carries one of these labels. The two kinds are
 * told apart by shape (dashed vs. solid outline, hollow vs. filled dot), not
 * only by colour.
 */

export const IMPLEMENTATION_COPY: Record<ImplementationKind, { label: string; definition: string }> = {
  simulation: {
    label: 'Simülasyon',
    definition:
      'Üretimde kullanılan bir bileşenin eğitim amaçlı, küçültülmüş karşılığı. Hesaplar gerçekten yapılır, ama üretimdeki bileşenle aynı sonucu vermez.',
  },
  real: {
    label: 'Gerçek algoritma',
    definition:
      'Algoritmanın standart tanımına uygun, eksiksiz uygulaması. Gösterilen sonuçlar gerçekten hesaplanır.',
  },
};

export function ImplementationBadge({ kind }: { kind: ImplementationKind }) {
  const isSimulation = kind === 'simulation';
  return (
    <span
      className={
        'inline-flex items-center gap-1.5 rounded-sm border border-line-strong px-1.5 py-px text-xs font-medium text-ink ' +
        (isSimulation ? 'border-dashed' : 'border-solid')
      }
    >
      <svg viewBox="0 0 8 8" className="size-2" aria-hidden="true" focusable="false">
        {isSimulation ? (
          <circle cx="4" cy="4" r="3" fill="none" className="stroke-ink-muted" strokeWidth={1.4} />
        ) : (
          <circle cx="4" cy="4" r="3.5" className="fill-accent" />
        )}
      </svg>
      {IMPLEMENTATION_COPY[kind].label}
    </span>
  );
}
