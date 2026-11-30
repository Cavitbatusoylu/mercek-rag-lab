import type { ComponentPropsWithRef } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md';

const BASE =
  'inline-flex shrink-0 select-none items-center justify-center gap-2 rounded-md font-medium ' +
  'transition-[background-color,color,box-shadow,transform,translate,scale] duration-(--mk-duration-fast) ease-(--mk-ease-standard) ' +
  'enabled:active:scale-[0.97] ' +
  'disabled:cursor-not-allowed disabled:opacity-50';

const VARIANTS: Record<ButtonVariant, string> = {
  // Hover mixes the accent toward the ink colour, which raises contrast in
  // both themes instead of washing the button out.
  primary:
    'bg-accent text-on-accent shadow-glow hover:bg-[color-mix(in_oklab,var(--mk-accent)_84%,var(--mk-ink))] active:translate-y-px',
  secondary: 'border border-line-strong bg-raised text-ink shadow-card hover:bg-sunken active:translate-y-px',
  ghost: 'text-ink-muted hover:bg-sunken hover:text-ink',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-sm',
  md: 'h-10 px-4 text-sm',
};

/** React 19 passes `ref` as a normal prop, so it reaches the <button> through the spread. */
export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  const classes = [BASE, VARIANTS[variant], SIZES[size], className].filter(Boolean).join(' ');
  return <button type={type} className={classes} {...props} />;
}
