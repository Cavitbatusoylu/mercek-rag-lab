import { m, useInView } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePrefersReducedMotion } from './MotionProvider';
import { EASE } from './tokens';

/** Longer than the UI durations: these are one-off entrances, not feedback. */
const ENTRANCE = 0.6;

/**
 * Fades and lifts its content into place the first time it scrolls into
 * view. With "reduce motion" on, MotionConfig drops the movement and keeps
 * only a short fade.
 */
export function Reveal({
  children,
  delay = 0,
  y = 18,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: ENTRANCE, ease: [...EASE.standard], delay }}
    >
      {children}
    </m.div>
  );
}

/**
 * Counts from zero to `value` when first visible. Screen readers get the
 * final value only; the moving digits are hidden from them.
 */
export function CountUp({
  value,
  format = (n) => String(Math.round(n)),
  duration = 1.2,
  className,
}: {
  value: number;
  format?: (n: number) => string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reduced = usePrefersReducedMotion();
  const [shown, setShown] = useState(reduced ? value : 0);

  useEffect(() => {
    if (reduced) {
      setShown(value);
      return;
    }
    if (!inView) return;
    // A small requestAnimationFrame loop: Motion's `animate` would pull its
    // whole animation engine into the first bundle for one number.
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / (duration * 1000));
      setShown(value * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, reduced, value, duration]);

  return (
    <span ref={ref} className={className}>
      <span aria-hidden="true">{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}
