/** Turkish number formatting for the lab UI and exports. */

const metric = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const milliseconds = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 });
const integer = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 3 });

export const UNDEFINED_METRIC = 'tanımsız';

export function formatMetric(value: number | null): string {
  return value === null ? UNDEFINED_METRIC : metric.format(value);
}

/** Signed difference with a real minus sign; exact zero reads "0,000". */
export function formatDelta(value: number | null): string {
  if (value === null) return '—';
  const rounded = Number(value.toFixed(3));
  if (rounded === 0) return metric.format(0);
  return `${rounded > 0 ? '+' : '−'}${metric.format(Math.abs(rounded))}`;
}

export function formatDuration(ms: number): string {
  return ms < 0.1 ? '< 0,1 ms' : `${milliseconds.format(ms)} ms`;
}

export const formatInteger = (value: number): string => integer.format(value);

/** Up to three decimals, trailing zeros dropped ("1,2", "0,75", "3"). */
export const formatDecimal = (value: number): string => decimal.format(value);
