import * as Dialog from '@radix-ui/react-dialog';
import { m } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { clearSourceMark, useSourceMark } from '../../lab/sourceMark';
import { resolveConfig } from '../../core/pipeline/config';
import { REGISTRIES } from '../../lab/runs';
import { SourceViewer } from '../../lab/ui/SourceViewer';
import { useMediaQuery } from '../../lib/useMediaQuery';
import { CloseIcon } from '../../ui/icons';
import { toSource } from '../documents';
import { getWorkspaceCorpus, runWorkspaceQuery } from '../run';
import { createWorkspaceStore, useWorkspace } from '../store';
import { InputPanel } from './InputPanel';
import { OutputPanel } from './OutputPanel';
import { SPRING } from './motion';
import { StagesPanel } from './StagesPanel';

const store = createWorkspaceStore(REGISTRIES);

type Tab = 'input' | 'stages' | 'output';
const TABS: readonly (readonly [Tab, string])[] = [
  ['input', '1 · Girdi'],
  ['stages', '2 · Aşamalar'],
  ['output', '3 · Çıktılar'],
];

/** Three columns from this width up; tabs below it. */
const THREE_COLUMNS = '(min-width: 64rem)';

/**
 * The project workspace: the visitor brings their own documents (left),
 * follows every pipeline stage in detail (middle) and gets the results
 * (right). Everything runs in this browser.
 */
export function WorkspacePage() {
  const state = useWorkspace(store);
  const wide = useMediaQuery(THREE_COLUMNS);
  const [tab, setTab] = useState<Tab>('input');
  const sources = useMemo(() => state.documents.map(toSource), [state.documents]);
  const corpus = useMemo(
    () => (state.documents.length > 0 ? getWorkspaceCorpus(REGISTRIES, state.documents, state.config) : null),
    [state.documents, state.config],
  );
  const trace = useMemo(() => (corpus ? runWorkspaceQuery(corpus, state.query) : null), [corpus, state.query]);

  // A range marked on another lab page must not open this page's source window.
  useEffect(() => clearSourceMark(), []);

  // On narrow screens, running a question shows its results.
  const lastQuery = useRef(state.query);
  useEffect(() => {
    if (state.query && state.query !== lastQuery.current && !wide) setTab('output');
    lastQuery.current = state.query;
  }, [state.query, wide]);

  const column = (id: Tab, extra: string) =>
    'relative min-h-0 overflow-y-auto ' + extra + (wide ? '' : tab === id ? ' mk-panel-in' : ' hidden');

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-line bg-canvas px-4 py-3 md:px-5">
        <h1 id="page-title" className="text-lg font-semibold">
          Proje alanı
        </h1>
        <p className="text-sm text-ink-muted">
          Kendi belgelerinle küçük bir RAG projesi kur ve her aşamada ne olduğunu gör. Getirim gerçek; cevap, bulunan parçalardan kaynak numarasıyla alıntılanır.
        </p>
      </div>

      {!wide && (
        <div role="tablist" aria-label="Proje alanı bölümleri" className="grid shrink-0 grid-cols-3 border-b border-line bg-surface">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`workspace-tab-${id}`}
              aria-selected={tab === id}
              aria-controls={`workspace-col-${id}`}
              onClick={() => setTab(id)}
              className={
                'relative px-2 py-2.5 text-sm font-medium transition-colors ' + (tab === id ? 'text-ink' : 'text-ink-muted hover:text-ink')
              }
            >
              {label}
              {tab === id && (
                <m.span
                  layoutId="workspace-tab-indicator"
                  aria-hidden="true"
                  className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-accent"
                  transition={SPRING}
                />
              )}
            </button>
          ))}
        </div>
      )}

      <div className={'min-h-0 flex-1 ' + (wide ? 'grid grid-cols-[minmax(18rem,22rem)_minmax(0,1fr)_minmax(20rem,26rem)]' : 'flex flex-col')}>
        <section
          id="workspace-col-input"
          aria-label="Girdi"
          {...(!wide && { role: 'tabpanel', 'aria-labelledby': 'workspace-tab-input' })}
          className={column('input', 'flex-1 bg-surface lg:border-r lg:border-line')}
        >
          <InputPanel store={store} state={state} />
        </section>
        <section
          id="workspace-col-stages"
          aria-label="Aşamalar"
          {...(!wide && { role: 'tabpanel', 'aria-labelledby': 'workspace-tab-stages' })}
          className={column('stages', 'flex-1 bg-canvas')}
        >
          <StagesPanel key={state.query} documents={state.documents} sources={sources} corpus={corpus} trace={trace} runId={state.runId} />
        </section>
        <section
          id="workspace-col-output"
          aria-label="Çıktılar"
          {...(!wide && { role: 'tabpanel', 'aria-labelledby': 'workspace-tab-output' })}
          className={column('output', 'flex-1 bg-surface lg:border-l lg:border-line')}
        >
          <OutputPanel
            documents={state.documents}
            trace={trace}
            onSetThreshold={(minScore) => store.setConfig(resolveConfig(REGISTRIES, { ...state.config, minScore }))}
            runId={state.runId}
          />
        </section>
      </div>

      {sources.length > 0 && <SourceDialog sources={sources} />}
    </div>
  );
}

/** Opens when a chunk is chosen with “Kaynakta göster” and marks its range in the original text. */
function SourceDialog({ sources }: { sources: ReturnType<typeof toSource>[] }) {
  const mark = useSourceMark();
  const [open, setOpen] = useState(false);
  const returnFocus = useRef<HTMLElement | null>(null);
  const known = mark !== null && sources.some((source) => source.id === mark.sourceId);

  // Every new “Kaynakta göster” (a new nonce) opens the window. Clearing the
  // mark or switching documents inside it keeps it open.
  useEffect(() => {
    if (!mark) return;
    if (!known) {
      clearSourceMark();
      return;
    }
    if (document.activeElement instanceof HTMLElement) returnFocus.current = document.activeElement;
    setOpen(true);
  }, [mark, known]);

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) clearSourceMark();
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="mk-scrim fixed inset-0 z-40 bg-scrim" />
        <Dialog.Content
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocus.current?.focus({ preventScroll: true });
          }}
          className="fixed inset-x-3 top-[5vh] bottom-[5vh] z-50 mx-auto flex max-w-4xl flex-col rounded-lg border border-line bg-raised shadow-drawer"
        >
          <div className="flex h-(--mk-topbar-height) shrink-0 items-center justify-between border-b border-line pr-2 pl-4">
            <Dialog.Title className="text-base font-semibold">Kaynak metin</Dialog.Title>
            <Dialog.Close
              className="grid size-9 place-items-center rounded-md text-lg text-ink-muted hover:bg-sunken hover:text-ink"
              aria-label="Kaynak penceresini kapat"
            >
              <CloseIcon />
            </Dialog.Close>
          </div>
          <div className="relative min-h-0 flex-1 overflow-y-auto p-4">
            <SourceViewer sources={sources} showHeading={false} />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
