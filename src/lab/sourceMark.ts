import { useSyncExternalStore } from 'react';
import type { CharRange } from '../core/types';

/**
 * The range currently marked in the source viewer. Shared between the page
 * and the side panel (they are separate React subtrees), so it lives in a
 * tiny external store instead of component state.
 */

export interface SourceMark {
  readonly sourceId: string;
  readonly range: CharRange;
  /** What the range is, e.g. "2. kanıt" or "Parça bal-arisi:3". */
  readonly label: string;
  /** Changes on every request, so marking the same range again still scrolls to it. */
  readonly nonce: number;
}

export const SOURCE_MARK_ELEMENT_ID = 'mk-source-mark';

let current: SourceMark | null = null;
let counter = 0;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function markSource(mark: Omit<SourceMark, 'nonce'>): void {
  counter += 1;
  current = { ...mark, nonce: counter };
  emit();
}

export function clearSourceMark(): void {
  if (current === null) return;
  current = null;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSourceMark(): SourceMark | null {
  return useSyncExternalStore(subscribe, () => current, () => null);
}

/** Scrolls the marked range into view and moves keyboard focus to it. */
export function revealSourceMark(): void {
  const element = document.getElementById(SOURCE_MARK_ELEMENT_ID);
  if (!element) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  element.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
  element.focus({ preventScroll: true });
}
