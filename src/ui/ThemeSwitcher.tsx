import { m } from 'motion/react';
import type { ComponentType, SVGProps } from 'react';
import { flushSync } from 'react-dom';
import { useTheme } from '../lib/theme/ThemeProvider';
import type { ThemePreference } from '../lib/theme/theme';
import { MonitorIcon, MoonIcon, SunIcon } from './icons';

const OPTIONS: ReadonlyArray<{
  value: ThemePreference;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
}> = [
  { value: 'system', label: 'Sistem ayarını izle', Icon: MonitorIcon },
  { value: 'light', label: 'Açık tema', Icon: SunIcon },
  { value: 'dark', label: 'Koyu tema', Icon: MoonIcon },
];

/** Native radio group: arrow keys move between options without extra code. */
export function ThemeSwitcher() {
  const { preference, setPreference } = useTheme();

  // Where supported, the new theme spreads out from the chosen button
  // (View Transitions API); elsewhere, or with reduced motion, it switches at once.
  const choose = (value: ThemePreference, origin: HTMLElement) => {
    const doc = document as Document & { startViewTransition?: (update: () => void) => unknown };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!doc.startViewTransition || reduced) {
      setPreference(value);
      return;
    }
    const rect = (origin.closest('label') ?? origin).getBoundingClientRect();
    const root = document.documentElement;
    root.style.setProperty('--mk-vt-x', `${rect.left + rect.width / 2}px`);
    root.style.setProperty('--mk-vt-y', `${rect.top + rect.height / 2}px`);
    root.classList.add('mk-theme-transition');
    const transition = doc.startViewTransition(() => flushSync(() => setPreference(value))) as { finished?: Promise<void> };
    void transition.finished?.finally(() => root.classList.remove('mk-theme-transition'));
  };

  return (
    <fieldset className="flex items-center rounded-md border border-line-strong p-0.5">
      <legend className="sr-only">Tema</legend>
      {OPTIONS.map(({ value, label, Icon }) => (
        <label
          key={value}
          title={label}
          className={
            'grid size-8 cursor-pointer place-items-center rounded-sm text-base text-ink-muted ' +
            'transition-colors duration-(--mk-duration-fast) hover:text-ink ' +
            'has-checked:bg-accent-soft has-checked:text-accent ' +
            'has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-focus'
          }
        >
          <input
            type="radio"
            name="mk-theme"
            value={value}
            checked={preference === value}
            onChange={(event) => choose(value, event.currentTarget)}
            className="sr-only"
          />
          <m.span
            aria-hidden="true"
            className="grid place-items-center"
            animate={preference === value ? { rotate: 0, scale: 1.12 } : { rotate: value === 'light' ? -45 : 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 380, damping: 18 }}
          >
            <Icon />
          </m.span>
          <span className="sr-only">{label}</span>
        </label>
      ))}
    </fieldset>
  );
}
