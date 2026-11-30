import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { m } from 'motion/react';
import { formatHash } from '../lib/router/hash';
import { MEDIA, useMediaQuery } from '../lib/useMediaQuery';
import { BrandMark } from '../ui/BrandMark';
import { Button } from '../ui/Button';
import { Drawer } from '../ui/Drawer';
import { MenuIcon, PanelRightIcon } from '../ui/icons';
import { ThemeSwitcher } from '../ui/ThemeSwitcher';
import { EASE } from '../ui/motion/tokens';
import { InspectorPanel } from './InspectorPanel';
import { NavPanel } from './NavPanel';
import { LANDING_PATH } from './routes';
import { ShellContext, type Focusable, type ShellApi } from './shellContext';

const APP_NAME = 'Mercek RAG Lab';
const INSPECTOR_TITLE = 'Kanıtlar, ayarlar ve açıklamalar';

interface AppShellProps {
  path: string;
  title: string;
  Page: ComponentType;
  Inspector?: ComponentType | undefined;
  /** Wide pages (the lab) use more of the content area than reading pages. */
  wide?: boolean | undefined;
  /**
   * The page fills the whole area under the top bar and lays out its own
   * columns (the project workspace). Navigation opens from the top bar as
   * a drawer, and there is no inspector.
   */
  fill?: boolean | undefined;
}

/**
 * Three-panel layout.
 *   >= 80rem : navigation | content | inspector
 *   >= 48rem : navigation | content   (inspector opens as a drawer)
 *   <  48rem : content + bottom bar   (both side panels open as drawers)
 */
export function AppShell({ path, title, Page, Inspector = InspectorPanel, wide = false, fill = false }: AppShellProps) {
  const navDocked = useMediaQuery(MEDIA.navDocked) && !fill;
  const inspectorDocked = useMediaQuery(MEDIA.inspectorDocked) && !fill;
  const [navOpen, setNavOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);
  // Where focus goes when each drawer closes: the button that opened it, or
  // <main> when the drawer was closed by following a navigation link.
  const navReturnFocus = useRef<Focusable | null>(null);
  const inspectorReturnFocus = useRef<Focusable | null>(null);
  const inspectorIsDrawer = inspectorOpen && !inspectorDocked;

  const shell = useMemo<ShellApi>(
    () => ({
      leaveInspector(target) {
        if (!inspectorIsDrawer) return;
        inspectorReturnFocus.current = target;
        setInspectorOpen(false);
      },
    }),
    [inspectorIsDrawer],
  );

  const openNav = (event: MouseEvent<HTMLButtonElement>) => {
    navReturnFocus.current = event.currentTarget;
    setNavOpen(true);
  };
  const openInspector = (event: MouseEvent<HTMLButtonElement>) => {
    inspectorReturnFocus.current = event.currentTarget;
    setInspectorOpen(true);
  };
  const closeNavAfterNavigation = () => {
    navReturnFocus.current = mainRef.current;
    setNavOpen(false);
  };

  // A drawer that becomes docked on resize must not reappear later.
  useEffect(() => {
    if (navDocked) setNavOpen(false);
  }, [navDocked]);
  useEffect(() => {
    if (inspectorDocked) setInspectorOpen(false);
  }, [inspectorDocked]);

  // Route change: update the title and move focus to the new content so
  // screen-reader and keyboard users land at the start of the page.
  useEffect(() => {
    document.title = `${title} | ${APP_NAME}`;
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    mainRef.current?.focus({ preventScroll: true });
    mainRef.current?.scrollTo({ top: 0 });
  }, [path, title]);

  return (
    <ShellContext.Provider value={shell}>
      <div className="flex h-dvh flex-col bg-canvas text-ink">
        <a
          href="#main"
          onClick={(event) => {
            event.preventDefault();
            mainRef.current?.focus();
          }}
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-raised focus:px-3 focus:py-2 focus:text-sm focus:font-medium"
        >
          Ana içeriğe geç
        </a>

        <div aria-hidden="true" className="mk-gradient-line h-0.5 shrink-0" />
        <header className="flex h-(--mk-topbar-height) shrink-0 items-center gap-3 border-b border-line bg-surface px-3 md:px-4">
          {fill && (
            <Button size="sm" variant="ghost" aria-haspopup="dialog" onClick={openNav}>
              <MenuIcon className="text-base" />
              Menü
            </Button>
          )}
          <a href={formatHash(LANDING_PATH)} className="flex min-w-0 items-center gap-2 rounded-sm whitespace-nowrap">
            <BrandMark className="size-7 shrink-0" />
            <span className="text-base font-semibold">Mercek</span>
            <span className="hidden text-base text-ink-muted sm:inline">RAG Lab</span>
            <span className="sr-only"> ana sayfası</span>
          </a>
          <div className="ml-auto flex items-center gap-2">
            {navDocked && !inspectorDocked && !fill && (
              <Button
                size="sm"
                variant="ghost"
                aria-haspopup="dialog"
                onClick={openInspector}
              >
                <PanelRightIcon className="text-base" />
                Yan panel
              </Button>
            )}
            <ThemeSwitcher />
          </div>
        </header>

        <div className="flex min-h-0 flex-1">
          {navDocked && (
            <aside
              aria-label="Gezinme paneli"
              className="relative w-(--mk-nav-width) shrink-0 overflow-y-auto border-r border-line bg-surface"
            >
              <NavPanel currentPath={path} />
            </aside>
          )}

          <main
            id="main"
            ref={mainRef}
            tabIndex={-1}
            aria-labelledby="page-title"
            className={'relative min-w-0 flex-1 outline-none ' + (fill ? 'overflow-hidden' : 'overflow-y-auto')}
          >
            {fill ? (
              <Suspense fallback={<Loading />}>
                <Page />
              </Suspense>
            ) : (
            <div
              className={
                'mx-auto px-4 py-8 md:px-8 ' +
                (wide ? 'max-w-(--mk-wide) md:py-10' : 'max-w-(--mk-measure) md:py-12')
              }
            >
              <Suspense fallback={<Loading />}>
                <m.div
                  key={path}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease: [...EASE.standard] }}
                >
                  <Page />
                </m.div>
              </Suspense>
            </div>
            )}
          </main>

          {inspectorDocked && (
            <aside
              aria-label={INSPECTOR_TITLE}
              className="relative w-(--mk-inspector-width) shrink-0 overflow-y-auto border-l border-line bg-surface"
            >
              <Suspense fallback={<Loading />}>
                <Inspector />
              </Suspense>
            </aside>
          )}
        </div>

        {!navDocked && !fill && (
          <div className="grid h-(--mk-bottombar-height) shrink-0 grid-cols-2 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
            <BottomBarButton label="Menü" onClick={openNav}>
              <MenuIcon />
            </BottomBarButton>
            <BottomBarButton label="Yan panel" onClick={openInspector}>
              <PanelRightIcon />
            </BottomBarButton>
          </div>
        )}

        <Drawer
          open={navOpen && !navDocked}
          onOpenChange={setNavOpen}
          side="left"
          title="Gezinme"
          returnFocusRef={navReturnFocus}
        >
          <NavPanel currentPath={path} onNavigate={closeNavAfterNavigation} />
        </Drawer>
        {!fill && (
        <Drawer
          open={inspectorIsDrawer}
          onOpenChange={setInspectorOpen}
          side="right"
          title={INSPECTOR_TITLE}
          returnFocusRef={inspectorReturnFocus}
        >
          <Suspense fallback={<Loading />}>
            <Inspector />
          </Suspense>
        </Drawer>
        )}
      </div>
    </ShellContext.Provider>
  );
}

function Loading() {
  return (
    <p role="status" className="px-5 py-5 text-sm text-ink-muted">
      Yükleniyor…
    </p>
  );
}

function BottomBarButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={onClick}
      className="flex flex-col items-center justify-center gap-0.5 text-xs text-ink-muted hover:text-ink [&>svg]:text-xl"
    >
      {children}
      {label}
    </button>
  );
}
