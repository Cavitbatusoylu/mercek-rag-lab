import { describe, expect, it } from 'vitest';
import tokensCss from '../styles/tokens.css?raw';
import { DURATION } from '../ui/motion/tokens';
import { contrastRatio } from './contrast';
import { COLOR_TOKENS, CONTRAST_REQUIREMENTS } from './tokenCatalog';

type Theme = 'light' | 'dark';

function readThemeBlock(theme: Theme): Record<string, string> {
  const selector = theme === 'light' ? String.raw`\[data-theme='light'\]` : String.raw`\[data-theme='dark'\]`;
  const block = new RegExp(`${selector}\\s*\\{([^}]*)\\}`).exec(tokensCss)?.[1];
  if (!block) throw new Error(`No ${theme} block found in tokens.css`);
  const values: Record<string, string> = {};
  for (const match of block.matchAll(/--mk-([a-z-]+):\s*(#[0-9a-f]{6})\s*;/gi)) {
    const [, name, value] = match;
    if (name && value) values[name] = value;
  }
  return values;
}

const THEMES: readonly Theme[] = ['light', 'dark'];

describe.each(THEMES)('%s theme tokens', (theme) => {
  const values = readThemeBlock(theme);

  it('defines every catalogued colour token', () => {
    for (const token of COLOR_TOKENS) {
      expect(values, `--mk-${token.name}`).toHaveProperty(token.name);
    }
  });

  it.each(CONTRAST_REQUIREMENTS.map((r) => [`${r.fg} on ${r.bg}`, r] as const))(
    '%s meets WCAG AA',
    (_label, requirement) => {
      const fg = values[requirement.fg];
      const bg = values[requirement.bg];
      expect(fg, `--mk-${requirement.fg}`).toBeDefined();
      expect(bg, `--mk-${requirement.bg}`).toBeDefined();
      expect(contrastRatio(fg!, bg!)).toBeGreaterThanOrEqual(requirement.min);
    },
  );
});

describe('motion tokens', () => {
  it('CSS durations match the Motion (TS) durations', () => {
    for (const [name, seconds] of Object.entries(DURATION)) {
      const match = new RegExp(`--mk-duration-${name}:\\s*(\\d+)ms`).exec(tokensCss);
      expect(match?.[1], `--mk-duration-${name}`).toBeDefined();
      expect(Number(match?.[1])).toBe(Math.round(seconds * 1000));
    }
  });

  it('collapses CSS durations under prefers-reduced-motion', () => {
    const reduced = /@media \(prefers-reduced-motion: reduce\)\s*\{\s*:root\s*\{([^}]*)\}/.exec(tokensCss)?.[1] ?? '';
    for (const name of Object.keys(DURATION)) {
      expect(reduced).toMatch(new RegExp(`--mk-duration-${name}:\\s*0ms`));
    }
  });
});
