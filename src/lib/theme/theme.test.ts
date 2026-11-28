import { describe, expect, it } from 'vitest';
import { isThemePreference, parseThemePreference, resolveTheme } from './theme';

describe('parseThemePreference', () => {
  it.each(['system', 'light', 'dark'] as const)('accepts %s', (value) => {
    expect(parseThemePreference(value)).toBe(value);
  });

  it.each([null, undefined, '', 'Dark', 'blue', '{"theme":"dark"}'])(
    'falls back to system for %j',
    (value) => {
      expect(parseThemePreference(value)).toBe('system');
    },
  );
});

describe('isThemePreference', () => {
  it('rejects non-strings', () => {
    expect(isThemePreference(1)).toBe(false);
    expect(isThemePreference({})).toBe(false);
  });
});

describe('resolveTheme', () => {
  it('follows the system only when the preference is "system"', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });

  it('lets an explicit choice override the system', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
});
