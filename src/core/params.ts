/**
 * Declarative parameter specs. Components describe their settings with these
 * so the settings panel and shareable links can be generated from the
 * registry instead of being hand-written per component.
 */

interface ParamSpecBase {
  readonly key: string;
  /** Turkish label for the settings panel. */
  readonly label: string;
  /** Optional Turkish help text. */
  readonly description?: string;
}

export interface NumberParamSpec extends ParamSpecBase {
  readonly kind: 'number';
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly default: number;
}

export interface BooleanParamSpec extends ParamSpecBase {
  readonly kind: 'boolean';
  readonly default: boolean;
}

export interface SelectParamSpec extends ParamSpecBase {
  readonly kind: 'select';
  readonly options: readonly { readonly value: string; readonly label: string }[];
  readonly default: string;
}

export type ParamSpec = NumberParamSpec | BooleanParamSpec | SelectParamSpec;

export type ParamValue = number | boolean | string;
export type ParamValues = Readonly<Record<string, ParamValue>>;

function decimalsOf(step: number): number {
  const [, fraction = ''] = String(step).split('.');
  return fraction.length;
}

/** Rounds to the nearest multiple of `step` counted from `min`, then clamps to [min, max]. */
export function snapToStep(value: number, min: number, max: number, step: number): number {
  const snapped = step > 0 ? min + Math.round((value - min) / step) * step : value;
  const clamped = Math.min(max, Math.max(min, snapped));
  return Number(clamped.toFixed(decimalsOf(step))); // removes float noise such as 1.3000000000000003
}

/**
 * Fills in defaults and repairs invalid input, so values coming from a
 * shared link or an old saved state can never crash a component:
 *   - numbers are snapped to their step and clamped to [min, max], so an
 *     integer parameter (e.g. a chunk size) is always an integer;
 *     non-finite numbers fall back to the default
 *   - wrong types and unknown select options fall back to the default
 *   - keys without a spec are dropped
 */
export function resolveParams(
  specs: readonly ParamSpec[],
  values: Readonly<Record<string, unknown>> = {},
): ParamValues {
  const resolved: Record<string, ParamValue> = {};
  for (const spec of specs) {
    const value = values[spec.key];
    switch (spec.kind) {
      case 'number':
        resolved[spec.key] =
          typeof value === 'number' && Number.isFinite(value)
            ? snapToStep(value, spec.min, spec.max, spec.step)
            : spec.default;
        break;
      case 'boolean':
        resolved[spec.key] = typeof value === 'boolean' ? value : spec.default;
        break;
      case 'select':
        resolved[spec.key] =
          typeof value === 'string' && spec.options.some((option) => option.value === value)
            ? value
            : spec.default;
        break;
    }
  }
  return resolved;
}

function read(values: ParamValues, key: string): ParamValue {
  const value = values[key];
  if (value === undefined) throw new Error(`Parameter "${key}" is missing; call resolveParams first`);
  return value;
}

export function numberParam(values: ParamValues, key: string): number {
  const value = read(values, key);
  if (typeof value !== 'number') throw new Error(`Parameter "${key}" must be a number`);
  return value;
}

export function booleanParam(values: ParamValues, key: string): boolean {
  const value = read(values, key);
  if (typeof value !== 'boolean') throw new Error(`Parameter "${key}" must be a boolean`);
  return value;
}

export function stringParam(values: ParamValues, key: string): string {
  const value = read(values, key);
  if (typeof value !== 'string') throw new Error(`Parameter "${key}" must be a string`);
  return value;
}
