/**
 * The four decorative hues as static Tailwind class names (Tailwind only
 * generates classes it can see written out in full).
 */
export type Hue = 'accent' | 'iris' | 'honey' | 'sky';

export interface HueClasses {
  readonly text: string;
  readonly soft: string;
  readonly solid: string;
  readonly hoverBorder: string;
  readonly topBorder: string;
  /** CSS value, for gradients and the pointer spotlight. */
  readonly css: string;
}

export const HUES: Readonly<Record<Hue, HueClasses>> = {
  accent: { text: 'text-accent', soft: 'bg-accent-soft', solid: 'bg-accent', hoverBorder: 'hover:border-accent', topBorder: 'border-t-accent', css: 'var(--mk-accent)' },
  iris: { text: 'text-iris', soft: 'bg-iris-soft', solid: 'bg-iris', hoverBorder: 'hover:border-iris', topBorder: 'border-t-iris', css: 'var(--mk-iris)' },
  honey: { text: 'text-honey', soft: 'bg-honey-soft', solid: 'bg-honey', hoverBorder: 'hover:border-honey', topBorder: 'border-t-honey', css: 'var(--mk-honey)' },
  sky: { text: 'text-sky', soft: 'bg-sky-soft', solid: 'bg-sky', hoverBorder: 'hover:border-sky', topBorder: 'border-t-sky', css: 'var(--mk-sky)' },
};
