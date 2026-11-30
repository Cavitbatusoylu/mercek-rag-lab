import { AnimatePresence, m } from 'motion/react';
import type { ReactNode } from 'react';
import { usePrefersReducedMotion } from './MotionProvider';
import { EASE } from './tokens';

/**
 * Shared motion pieces used across the app. Motion components follow
 * the OS "reduce motion" setting through MotionConfig (movement removed,
 * fades kept); purely decorative effects are skipped entirely.
 */

export const SPRING = { type: 'spring', stiffness: 420, damping: 32 } as const;

const PARTICLE_COLOURS = ['bg-accent', 'bg-honey', 'bg-iris', 'bg-sky'] as const;
const PARTICLES = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2 + (i % 2) * 0.2;
  const distance = 34 + (i % 3) * 14;
  return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, colour: PARTICLE_COLOURS[i % 4]!, size: i % 3 === 0 ? 7 : 5 };
});

/** A one-off burst of coloured dots, replayed whenever `id` changes. Decoration only. */
export function Burst({ id, className = 'top-1/2 left-6' }: { id: number | string; className?: string }) {
  const reduced = usePrefersReducedMotion();
  if (reduced) return null;
  return (
    <span key={id} aria-hidden="true" className={'pointer-events-none absolute z-10 ' + className}>
      {PARTICLES.map((particle, index) => (
        <m.span
          key={index}
          className={'absolute rounded-full ' + particle.colour}
          style={{ width: particle.size, height: particle.size }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 0.4 }}
          animate={{ x: particle.x, y: particle.y, opacity: 0, scale: 1 }}
          transition={{ duration: 0.7, ease: [...EASE.standard], delay: index * 0.008 }}
        />
      ))}
    </span>
  );
}

/** A bar that grows from the left to `value` (0–1). */
export function GrowBar({ value, delay = 0, className = 'bg-accent' }: { value: number; delay?: number; className?: string }) {
  return (
    <span aria-hidden="true" className="relative block h-1.5 overflow-hidden rounded-full bg-sunken">
      <m.span
        className={'block h-full origin-left rounded-full ' + className}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: Math.max(0, Math.min(1, value)) }}
        transition={{ duration: 0.7, ease: [...EASE.standard], delay }}
      />
    </span>
  );
}

/** Opens and closes its content by animating the height. */
export function Collapse({ open, id, children }: { open: boolean; id: string; children: ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <m.div
          id={id}
          key="content"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.28, ease: [...EASE.standard] }}
          className="relative overflow-hidden"
        >
          {children}
        </m.div>
      )}
    </AnimatePresence>
  );
}

/** Text that briefly lights up whenever it changes, so updated numbers are noticed. */
export function Flash({ value, className = '' }: { value: string; className?: string }) {
  return (
    <span key={value} className={'mk-flash rounded-xs ' + className}>
      {value}
    </span>
  );
}
