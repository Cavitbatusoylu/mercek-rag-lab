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
