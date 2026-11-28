import type { Chunk } from '../types';

/** Turkish number formatting for explanations ("%62", "2,35"). */

function percentWith(digits: number) {
  return new Intl.NumberFormat('tr-TR', { style: 'percent', minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function decimalWith(digits: number) {
  return new Intl.NumberFormat('tr-TR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export const formatPercent = (value: number): string => percentWith(0).format(value);
export const formatScore = (value: number): string => decimalWith(2).format(value);

/**
 * Formats a value next to the threshold it is compared with, adding
 * decimals until the two read differently whenever they actually differ.
 * Without this, 0.797 against 0.8 would read "%80 … eşik %80".
 */
function distinct(value: number, threshold: number, format: (digits: number) => Intl.NumberFormat, base: number) {
  for (let digits = base; digits <= base + 4; digits += 1) {
    const formatter = format(digits);
    const pair = [formatter.format(value), formatter.format(threshold)] as const;
    if (value === threshold || pair[0] !== pair[1]) return pair;
  }
  const formatter = format(base + 4);
  return [formatter.format(value), formatter.format(threshold)] as const;
}

export const formatPercentPair = (value: number, threshold: number) => distinct(value, threshold, percentWith, 0);
export const formatScorePair = (value: number, threshold: number) => distinct(value, threshold, decimalWith, 2);

/** "Kaynak adı, satır 12" or "Kaynak adı, satır 12–14". */
export function describeChunk(chunk: Chunk): string {
  const { lineStart, lineEnd } = chunk.metadata.location;
  const lines = lineStart === lineEnd ? `satır ${lineStart}` : `satır ${lineStart}–${lineEnd}`;
  return `${chunk.metadata.sourceTitle}, ${lines}`;
}
