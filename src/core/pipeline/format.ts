import type { Chunk } from '../types';

/** Turkish number formatting for explanations ("%62", "2,35"). */
const percent = new Intl.NumberFormat('tr-TR', { style: 'percent', maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatPercent = (value: number): string => percent.format(value);
export const formatScore = (value: number): string => decimal.format(value);

/** "Kaynak adı, satır 12" or "Kaynak adı, satır 12–14". */
export function describeChunk(chunk: Chunk): string {
  const { lineStart, lineEnd } = chunk.metadata.location;
  const lines = lineStart === lineEnd ? `satır ${lineStart}` : `satır ${lineStart}–${lineEnd}`;
  return `${chunk.metadata.sourceTitle}, ${lines}`;
}
