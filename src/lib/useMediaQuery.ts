import { useCallback, useSyncExternalStore } from 'react';

function getMatchMedia(query: string): MediaQueryList | null {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null;
  return window.matchMedia(query);
}

/** Subscribes to a CSS media query and re-renders when it changes. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = getMatchMedia(query);
      if (!list) return () => {};
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => getMatchMedia(query)?.matches ?? false,
    () => false,
  );
}

/** Breakpoints mirror Tailwind's defaults (md = 48rem, xl = 80rem). */
export const MEDIA = {
  /** Left navigation is docked from this width up. */
  navDocked: '(min-width: 48rem)',
  /** Right inspector is docked from this width up. */
  inspectorDocked: '(min-width: 80rem)',
  prefersDark: '(prefers-color-scheme: dark)',
  reducedMotion: '(prefers-reduced-motion: reduce)',
} as const;
