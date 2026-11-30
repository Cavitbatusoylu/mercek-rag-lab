import { useId, type SVGProps } from 'react';

/**
 * The app logo: a lens resting on lines of source text, with the line under
 * the lens marked in honey, the app's core gesture of focusing on an evidence
 * range. Same artwork as public/favicon.svg (the simplified small-size cut of
 * public/logo.svg); it carries its own colours, so it reads on either theme.
 */
export function BrandMark(props: SVGProps<SVGSVGElement>) {
  const gradient = `${useId()}-tile`;
  return (
    <svg viewBox="0 0 512 512" aria-hidden="true" focusable="false" {...props}>
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#138a97" />
          <stop offset="1" stopColor="#084650" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="116" fill={`url(#${gradient})`} />
      <g strokeLinecap="round" fill="none">
        <path d="M70 186h70M70 236h52M70 286h70" stroke="#ffffff" strokeOpacity={0.6} strokeWidth={30} />
        <path d="M240 236h100" stroke="#f3bd57" strokeWidth={46} />
        <circle cx="290" cy="236" r="116" stroke="#ffffff" strokeWidth={40} />
        <path d="M385 331 428 374" stroke="#ffffff" strokeWidth={54} />
      </g>
    </svg>
  );
}
