import type { ParamSpec, ParamValue } from '../../core/params';
import { formatParamValue } from '../describe';

interface ParamControlProps {
  spec: ParamSpec;
  value: ParamValue;
  onChange: (value: ParamValue) => void;
  /** Makes ids unique when the same form appears twice (side-by-side). */
  idPrefix: string;
}

/** One settings control, generated from a parameter spec. */
export function ParamControl({ spec, value, onChange, idPrefix }: ParamControlProps) {
  const id = `${idPrefix}-${spec.key}`;
  const descriptionId = spec.description ? `${id}-description` : undefined;
  const description = spec.description ? (
    <p id={descriptionId} className="text-xs text-ink-muted">
      {spec.description}
    </p>
  ) : null;

  if (spec.kind === 'boolean') {
    return (
      <div className="space-y-1">
        <label htmlFor={id} className="flex items-start gap-2.5 text-sm text-ink">
          <input
            id={id}
            type="checkbox"
            checked={value === true}
            aria-describedby={descriptionId}
            onChange={(event) => onChange(event.currentTarget.checked)}
            className="mt-0.5 size-4 shrink-0 accent-(--mk-accent)"
          />
          <span>{spec.label}</span>
        </label>
        {description}
      </div>
    );
  }

  if (spec.kind === 'select') {
    return (
      <div className="space-y-1.5">
        <label htmlFor={id} className="block text-sm text-ink">
          {spec.label}
        </label>
        <select
          id={id}
          value={String(value)}
          aria-describedby={descriptionId}
          onChange={(event) => onChange(event.currentTarget.value)}
          className="h-9 w-full rounded-md border border-line-strong bg-raised px-2 text-sm text-ink"
        >
          {spec.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {description}
      </div>
    );
  }

  const shown = formatParamValue(spec, value);
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm text-ink">
          {spec.label}
        </label>
        <output htmlFor={id} className="shrink-0 text-sm font-medium text-ink tabular-nums">
          {shown}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={spec.min}
        max={spec.max}
        step={spec.step}
        value={typeof value === 'number' ? value : spec.default}
        aria-valuetext={shown}
        aria-describedby={descriptionId}
        onChange={(event) => onChange(Number(event.currentTarget.value))}
        className="block w-full accent-(--mk-accent)"
      />
      {description}
    </div>
  );
}
