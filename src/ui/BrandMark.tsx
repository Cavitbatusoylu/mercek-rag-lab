import type { SVGProps } from 'react';

/**
 * A lens resting on lines of text, with the span under the lens marked in
 * the accent colour: the app's core gesture of focusing on a source range.
 */
export function BrandMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false" {...props}>
      <path
        d="M2 7h4.5M2 11h3.5M2 15h4.5"
        className="stroke-ink-muted"
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <circle cx="14" cy="11" r="6" className="stroke-ink" strokeWidth={1.8} />
      <path d="M11 11h6" className="stroke-accent" strokeWidth={2.6} strokeLinecap="round" />
      <path d="M18.4 15.4 21.6 18.6" className="stroke-ink" strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
}
