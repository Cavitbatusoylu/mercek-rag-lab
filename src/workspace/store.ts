import { useSyncExternalStore } from 'react';
import { resolveConfig, type PipelineConfig } from '../core/pipeline/config';
import type { CoreRegistries } from '../core/registry';
import { readStorage, removeStorage, STORAGE_KEYS, writeStorage } from '../lib/storage';
import { parseStoredDocuments, type WorkspaceDocument } from './documents';

/**
 * State of the project workspace: the visitor's documents, the question
 * being asked, recent questions and the pipeline settings. It is kept in
 * localStorage so a reload does not lose the project; nothing is uploaded.
 */

export interface WorkspaceState {
  readonly documents: readonly WorkspaceDocument[];
  /** The question the pipeline last ran (empty: nothing asked yet). */
  readonly query: string;
  /** Most recent first, without duplicates. */
  readonly history: readonly string[];
  readonly config: PipelineConfig;
  /** False when the browser refused to store the last change. */
  readonly persisted: boolean;
  /**
   * Increases every time a question is run, even the same one again, so the
   * page can replay its run animation. Not stored.
   */
  readonly runId: number;
}

const HISTORY_SIZE = 8;

/** Default “yeterli bilgi yok” threshold in the workspace (BM25). */
export const WORKSPACE_MIN_SCORE = 1;

/**
 * Threshold after switching retriever in the workspace. Only BM25's
 * open-ended scores depend on corpus size; the others use their own default.
 */
export function workspaceMinScore(retrieverId: string): number | undefined {
  return retrieverId === 'bm25' ? WORKSPACE_MIN_SCORE : undefined;
}

export function createWorkspaceStore(registries: CoreRegistries) {
  // Small personal projects give lower BM25 scores than the bundled sample
  // set (few chunks, so low idf), so the abstention threshold starts lower.
  const defaults = resolveConfig(registries, { chunker: { id: 'structural' }, minScore: WORKSPACE_MIN_SCORE });

  function load(): WorkspaceState {
    const raw = readStorage(STORAGE_KEYS.workspace);
    if (raw === null) return { documents: [], query: '', history: [], config: defaults, persisted: true, runId: 0 };
    try {
      const json = JSON.parse(raw) as Record<string, unknown>;
      const history = Array.isArray(json.history) ? json.history.filter((q): q is string => typeof q === 'string').slice(0, HISTORY_SIZE) : [];
      return {
        documents: parseStoredDocuments(json.documents),
        query: typeof json.query === 'string' ? json.query : '',
        history,
        config: resolveConfig(registries, json.config),
        persisted: true,
        runId: 0,
      };
    } catch {
      return { documents: [], query: '', history: [], config: defaults, persisted: true, runId: 0 };
    }
  }

  let state: WorkspaceState | null = null;
  const listeners = new Set<() => void>();
  const current = () => (state ??= load());

  function set(patch: Partial<Omit<WorkspaceState, 'persisted' | 'runId'>>, run = false) {
    const next = { ...current(), ...patch };
    // Nothing worth keeping: drop the entry instead of storing an empty project.
    // Settings changed before any document was added still count.
    const empty =
      next.documents.length === 0 &&
      next.history.length === 0 &&
      next.query === '' &&
      JSON.stringify(next.config) === JSON.stringify(defaults);
    const persisted =
      empty
        ? removeStorage(STORAGE_KEYS.workspace)
        : writeStorage(
            STORAGE_KEYS.workspace,
            JSON.stringify({ documents: next.documents, query: next.query, history: next.history, config: next.config }),
          );
    state = { ...next, persisted, runId: next.runId + (run ? 1 : 0) };
    for (const listener of listeners) listener();
  }

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  return {
    defaults,
    get: current,
    subscribe,
    addDocuments(documents: readonly WorkspaceDocument[]) {
      set({ documents: [...current().documents, ...documents] });
    },
    replaceDocuments(documents: readonly WorkspaceDocument[]) {
      set({ documents });
    },
    removeDocument(id: string) {
      set({ documents: current().documents.filter((document) => document.id !== id) });
    },
    renameDocument(id: string, title: string) {
      const trimmed = title.trim();
      if (!trimmed) return;
      set({ documents: current().documents.map((document) => (document.id === id ? { ...document, title: trimmed } : document)) });
    },
    ask(query: string) {
      const trimmed = query.trim();
      if (!trimmed) {
        set({ query: '' });
        return;
      }
      set({ query: trimmed, history: [trimmed, ...current().history.filter((q) => q !== trimmed)].slice(0, HISTORY_SIZE) }, true);
    },
    clearHistory() {
      set({ history: [] });
    },
    setConfig(config: PipelineConfig) {
      set({ config });
    },
    /** Removes everything this page stored. */
    reset() {
      set({ documents: [], query: '', history: [], config: defaults });
    },
  };
}

export type WorkspaceStore = ReturnType<typeof createWorkspaceStore>;

export function useWorkspace(store: WorkspaceStore): WorkspaceState {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
