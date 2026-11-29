import { LazyMotion, MotionConfig } from 'motion/react';
import type { ReactNode } from 'react';
import { MEDIA, useMediaQuery } from '../../lib/useMediaQuery';
import { DURATION, EASE } from './tokens';

/**
 * Root motion configuration.
 *
 * `reducedMotion="user"` makes every Motion component honour the OS
 * "reduce motion" setting: transform and layout animations are disabled,
 * opacity changes are kept. CSS animations are handled separately in
 * src/styles/index.css.
 */
const loadFeatures = () => import('./features').then((module) => module.default);

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: DURATION.base, ease: [...EASE.standard] }}
    >
      {/* `m` components render immediately and start animating once the
          features arrive; `strict` forbids the heavier `motion` components. */}
      <LazyMotion features={loadFeatures} strict>
        {children}
      </LazyMotion>
    </MotionConfig>
  );
}

/**
 * For animations Motion cannot simplify on its own (e.g. a number counting
 * up, a scripted sequence): branch on this and jump straight to the end state.
 */
export function usePrefersReducedMotion(): boolean {
  return useMediaQuery(MEDIA.reducedMotion);
}
