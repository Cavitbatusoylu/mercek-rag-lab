import { Suspense, useEffect, useRef, type ComponentType } from 'react';
import { formatHash } from '../lib/router/hash';
import { BrandMark } from '../ui/BrandMark';
import { ThemeSwitcher } from '../ui/ThemeSwitcher';
import { APP_VERSION, REPOSITORY_URL } from './version';

const APP_NAME = 'Mercek RAG Lab';

const HEADER_LINKS = [
  { label: 'Dersler', path: '/learn/what-is-rag' },
  { label: 'Laboratuvar', path: '/lab/workspace' },
  { label: 'Türkçe katmanı', path: '/lab/turkish' },
] as const;

/**
 * Layout of the landing page: a single scrolling page with a slim header and
 * a footer, no side panels. It owns the same duties as AppShell for its page:
 * document title, skip link and a focusable <main>.
 */
export function LandingShell({ title, Page }: { title: string; Page: ComponentType }) {
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    document.title = `${APP_NAME} | ${title}`;
    // Arriving from another page: start at the top, with focus on the content.
    window.scrollTo({ top: 0 });
  }, [title]);

  return (
    <div className="min-h-dvh overflow-x-clip bg-canvas text-ink">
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

      <div aria-hidden="true" className="mk-gradient-line fixed inset-x-0 top-0 z-40 h-0.5" />
      <header className="sticky top-0 z-30 border-b border-line bg-[color-mix(in_oklab,var(--mk-canvas)_86%,transparent)] backdrop-blur-md">
        <div className="mx-auto flex h-(--mk-topbar-height) max-w-(--mk-wide) items-center gap-3 px-4 md:px-8">
          <a href={formatHash('/')}className="flex items-center gap-2 rounded-sm">
            <BrandMark className="size-6" />
            <span className="text-base font-semibold">Mercek</span>
            <span className="text-base text-ink-muted">RAG Lab</span>
            <span className="sr-only"> ana sayfası</span>
          </a>
          <nav aria-label="Bölümler" className="ml-6 hidden md:block">
            <ul className="flex items-center gap-1">
              {HEADER_LINKS.map((link) => (
                <li key={link.path}>
                  <a
                    href={formatHash(link.path)}
                    className="rounded-md px-3 py-1.5 text-sm text-ink-muted transition-colors duration-(--mk-duration-fast) hover:bg-sunken hover:text-ink"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <a
              href={formatHash('/learn')}
              className="hidden h-8 items-center rounded-md border border-line-strong px-3 text-sm font-medium transition-colors duration-(--mk-duration-fast) hover:bg-sunken sm:inline-flex"
            >
              Uygulamayı aç
            </a>
            <ThemeSwitcher />
          </div>
        </div>
      </header>

      <main id="main" ref={mainRef} tabIndex={-1} aria-labelledby="page-title" className="outline-none">
        <Suspense fallback={<p role="status" className="px-4 py-10 text-sm text-ink-muted">Yükleniyor…</p>}>
          <Page />
        </Suspense>
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto grid max-w-(--mk-wide) gap-8 px-4 py-10 text-sm md:grid-cols-[1.4fr_1fr_1fr] md:px-8">
          <div className="space-y-3">
            <p className="flex items-center gap-2">
              <BrandMark className="size-5" />
              <span className="font-semibold">Mercek RAG Lab</span>
              <span className="rounded-sm border border-line-strong px-1.5 py-px font-mono text-xs text-ink-muted">
                {APP_VERSION}
              </span>
            </p>
            <p className="max-w-[44ch] text-ink-muted">
              Türkçe odaklı, tamamen tarayıcıda çalışan bir RAG eğitim laboratuvarı. Hesap, sunucu ve
              izleyici yok. MIT lisanslı.
            </p>
          </div>
          <FooterColumn
            title="Öğren"
            links={[
              { label: 'Genel bakış', href: formatHash('/learn') },
              { label: 'RAG nedir?', href: formatHash('/learn/what-is-rag') },
              { label: 'Tokenizer ve token kavramı', href: formatHash('/learn/tokens') },
              { label: 'Kavram haritası', href: formatHash('/learn/concept-map') },
            ]}
          />
          <FooterColumn
            title="Proje"
            links={[
              { label: 'Laboratuvar', href: formatHash('/lab/workspace') },
              { label: 'Tasarım sistemi', href: formatHash('/design-system') },
              { label: 'Kaynak kod (GitHub)', href: REPOSITORY_URL, external: true },
              { label: 'Değerlendirme sonuçları', href: `${REPOSITORY_URL}/blob/main/docs/evaluation.md`, external: true },
            ]}
          />
        </div>
      </footer>
    </div>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: readonly { label: string; href: string; external?: boolean }[];
}) {
  return (
    <div>
      <h2 className="pb-2 text-xs font-semibold text-ink-muted">{title}</h2>
      <ul className="space-y-1.5">
        {links.map((link) => (
          <li key={link.href}>
            <a
              href={link.href}
              {...(link.external ? { rel: 'noreferrer' } : {})}
              className="rounded-sm text-ink underline decoration-line-strong decoration-1 underline-offset-4 hover:decoration-accent"
            >
              {link.label}
              {link.external && <span className="sr-only"> (GitHub’da açılır)</span>}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
