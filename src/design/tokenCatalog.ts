import { AA_NON_TEXT, AA_TEXT } from './contrast';

/** Colour tokens defined in src/styles/tokens.css (without the --mk- prefix). */
export const COLOR_TOKENS = [
  { name: 'canvas', role: 'Ana okuma alanı' },
  { name: 'surface', role: 'Yan paneller, üst çubuk' },
  { name: 'raised', role: 'Çekmeceler, açılır katmanlar' },
  { name: 'sunken', role: 'Gömülü alanlar, kod' },
  { name: 'line', role: 'Süsleyici ayraç' },
  { name: 'line-strong', role: 'Kontrol kenarı' },
  { name: 'ink', role: 'Birincil metin' },
  { name: 'ink-muted', role: 'İkincil metin' },
  { name: 'accent', role: 'Etkileşim vurgusu (bağlantı, düğme)' },
  { name: 'on-accent', role: 'Vurgu üstündeki metin' },
  { name: 'accent-soft', role: 'Seçili öğe zemini' },
  { name: 'focus', role: 'Odak halkası' },
  { name: 'mark-bg', role: 'Kanıt aralığı işareti' },
  { name: 'honey', role: 'Spektrum: bal (bölüm, ikon)' },
  { name: 'honey-soft', role: 'Spektrum: bal zemini' },
  { name: 'iris', role: 'Spektrum: süsen (bölüm, ikon)' },
  { name: 'iris-soft', role: 'Spektrum: süsen zemini' },
  { name: 'sky', role: 'Spektrum: gök (bölüm, ikon)' },
  { name: 'sky-soft', role: 'Spektrum: gök zemini' },
  { name: 'success', role: 'Durum: başarılı' },
  { name: 'warning', role: 'Durum: uyarı' },
  { name: 'danger', role: 'Durum: hata' },
] as const;

export type ColorTokenName = (typeof COLOR_TOKENS)[number]['name'] | 'success-soft' | 'warning-soft' | 'danger-soft';

export interface ContrastRequirement {
  readonly fg: ColorTokenName;
  readonly bg: ColorTokenName;
  readonly min: number;
  readonly kind: 'text' | 'non-text';
}

const SURFACES = ['canvas', 'surface', 'raised', 'sunken'] as const satisfies readonly ColorTokenName[];
const TEXT_ON_SURFACES = ['ink', 'ink-muted', 'accent', 'success', 'warning', 'danger', 'honey', 'iris', 'sky'] as const;
const SPECTRUM = ['honey', 'iris', 'sky'] as const;

/** Every pairing the UI is allowed to use, with its WCAG AA minimum. */
export const CONTRAST_REQUIREMENTS: readonly ContrastRequirement[] = [
  ...TEXT_ON_SURFACES.flatMap((fg) =>
    SURFACES.map((bg) => ({ fg, bg, min: AA_TEXT, kind: 'text' as const })),
  ),
  { fg: 'on-accent', bg: 'accent', min: AA_TEXT, kind: 'text' },
  { fg: 'ink', bg: 'accent-soft', min: AA_TEXT, kind: 'text' },
  { fg: 'ink-muted', bg: 'accent-soft', min: AA_TEXT, kind: 'text' },
  { fg: 'accent', bg: 'accent-soft', min: AA_TEXT, kind: 'text' },
  { fg: 'ink', bg: 'mark-bg', min: AA_TEXT, kind: 'text' },
  { fg: 'success', bg: 'success-soft', min: AA_TEXT, kind: 'text' },
  { fg: 'warning', bg: 'warning-soft', min: AA_TEXT, kind: 'text' },
  { fg: 'danger', bg: 'danger-soft', min: AA_TEXT, kind: 'text' },
  ...SPECTRUM.flatMap((hue) => [
    { fg: hue, bg: `${hue}-soft` as const, min: AA_TEXT, kind: 'text' as const },
    { fg: 'ink' as const, bg: `${hue}-soft` as const, min: AA_TEXT, kind: 'text' as const },
    { fg: 'ink-muted' as const, bg: `${hue}-soft` as const, min: AA_TEXT, kind: 'text' as const },
  ]),
  ...SURFACES.map((bg) => ({ fg: 'line-strong' as const, bg, min: AA_NON_TEXT, kind: 'non-text' as const })),
  ...SURFACES.map((bg) => ({ fg: 'focus' as const, bg, min: AA_NON_TEXT, kind: 'non-text' as const })),
];
