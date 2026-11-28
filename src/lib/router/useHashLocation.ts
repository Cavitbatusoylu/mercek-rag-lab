import { useMemo, useSyncExternalStore } from 'react';
import { formatHash, parseHash, type HashLocation, type QueryInit } from './hash';

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

const getSnapshot = () => window.location.hash;
const getServerSnapshot = () => '';

export function useHashLocation(): HashLocation {
  const hash = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return useMemo(() => parseHash(hash), [hash]);
}

export interface NavigateOptions {
  query?: QueryInit;
  /** Replace the current history entry instead of pushing a new one. */
  replace?: boolean;
}

export function navigate(path: string, options: NavigateOptions = {}): void {
  const target = formatHash(path, options.query);
  if (options.replace) {
    window.location.replace(target);
  } else {
    window.location.hash = target;
  }
}
