/**
 * Motion tokens for the Motion library (seconds / cubic-bezier arrays).
 * Mirrors the CSS custom properties in src/styles/tokens.css; a test keeps
 * the two in sync.
 */
export const DURATION = {
  fast: 0.12,
  base: 0.2,
  slow: 0.32,
} as const;

export const EASE = {
  standard: [0.2, 0, 0, 1],
  exit: [0.4, 0, 1, 1],
} as const satisfies Record<string, readonly [number, number, number, number]>;
