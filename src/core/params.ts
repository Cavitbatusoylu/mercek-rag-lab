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

/**
 * Fills in defaults and repairs invalid input, so values coming from a
 * shared link or an old saved state can never crash a component:
 *   - numbers outside [min, max] are clamped; non-finite numbers fall back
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
            ? Math.min(spec.max, Math.max(spec.min, value))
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
