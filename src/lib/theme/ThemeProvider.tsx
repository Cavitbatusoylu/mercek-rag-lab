import { createContext, use, useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { readStorage, STORAGE_KEYS, writeStorage } from '../storage';
import { MEDIA, useMediaQuery } from '../useMediaQuery';
import { parseThemePreference, resolveTheme, type ResolvedTheme, type ThemePreference } from './theme';

interface ThemeContextValue {
  preference: ThemePreference;
  resolved: ResolvedTheme;
  setPreference: (next: ThemePreference) => void;
  /** False when the browser refused to store the choice. */
  persisted: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(() =>
    parseThemePreference(readStorage(STORAGE_KEYS.theme)),
  );
  const [persisted, setPersisted] = useState(true);
  const systemPrefersDark = useMediaQuery(MEDIA.prefersDark);
  const resolved = resolveTheme(preference, systemPrefersDark);

  // Layout effect: apply before paint so switching never flashes.
  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-theme', resolved);
  }, [resolved]);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    setPersisted(writeStorage(STORAGE_KEYS.theme, next));
  }, []);

  const value = useMemo(
    () => ({ preference, resolved, setPreference, persisted }),
    [preference, resolved, setPreference, persisted],
  );

  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useTheme(): ThemeContextValue {
  const context = use(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside <ThemeProvider>');
  return context;
}
