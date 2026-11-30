import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveConfig } from '../core/pipeline/config';
import { REGISTRIES } from '../lab/runs';
import { STORAGE_KEYS } from '../lib/storage';
import { createDocument, type WorkspaceDocument } from './documents';
import { createWorkspaceStore, WORKSPACE_MIN_SCORE } from './store';

/** In-memory Storage; `failWrites` simulates a full or blocked store. */
class MemoryStorage implements Storage {
  readonly data = new Map<string, string>();
  failWrites = false;
  get length() {
    return this.data.size;
  }
  clear() {
    this.data.clear();
  }
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  key(index: number) {
    return [...this.data.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
  setItem(key: string, value: string) {
    if (this.failWrites) throw new DOMException('Quota exceeded', 'QuotaExceededError');
    this.data.set(key, value);
  }
}

const NOW = new Date(2026, 10, 30);

function doc(raw: string, title: string, existing: WorkspaceDocument[] = []): WorkspaceDocument {
  const result = createDocument({ raw, type: 'text', title }, existing, NOW);
  if (!result.ok) throw new Error(result.reason);
  return result.document;
}

let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
  vi.stubGlobal('localStorage', storage);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('workspace store', () => {
  it('starts empty, with the structural chunker and the lower abstention threshold', () => {
    const store = createWorkspaceStore(REGISTRIES);
    const state = store.get();
    expect(state.documents).toEqual([]);
    expect(state.query).toBe('');
    expect(state.history).toEqual([]);
    expect(state.runId).toBe(0);
    expect(state.config.chunker.id).toBe('structural');
    expect(state.config.minScore).toBe(WORKSPACE_MIN_SCORE);
    expect(store.defaults).toEqual(state.config);
  });

  it('persists documents and reloads them in a new store', () => {
    const first = createWorkspaceStore(REGISTRIES);
    const a = doc('Arılar kovanda yaşar.', 'Arılar');
    first.addDocuments([a]);
    expect(first.get().persisted).toBe(true);
    expect(storage.getItem(STORAGE_KEYS.workspace)).not.toBeNull();

    const second = createWorkspaceStore(REGISTRIES);
    expect(second.get().documents).toEqual([a]);
  });

  it('notifies subscribers on every change and stops after unsubscribing', () => {
    const store = createWorkspaceStore(REGISTRIES);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.ask('kovan');
    store.clearHistory();
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    store.ask('bal');
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('keeps question history most-recent-first, without duplicates, capped at eight', () => {
    const store = createWorkspaceStore(REGISTRIES);
    for (let i = 1; i <= 10; i++) store.ask(`soru ${i}`);
    store.ask('  soru 5  ');
    const { history, query } = store.get();
    expect(query).toBe('soru 5');
    expect(history[0]).toBe('soru 5');
    expect(history).toHaveLength(8);
    expect(new Set(history).size).toBe(history.length);
    expect(history).not.toContain('soru 1');
  });

  it('counts every run, even the same question again, but not an empty question', () => {
    const store = createWorkspaceStore(REGISTRIES);
    store.ask('kovan');
    store.ask('kovan');
    expect(store.get().runId).toBe(2);
    store.ask('   ');
    expect(store.get().runId).toBe(2);
    expect(store.get().query).toBe('');
    expect(store.get().history).toEqual(['kovan']);
  });

  it('renames with a trimmed title and ignores blank names', () => {
    const store = createWorkspaceStore(REGISTRIES);
    const a = doc('Arılar kovanda yaşar.', 'Arılar');
    store.addDocuments([a]);
    store.renameDocument(a.id, '  Kovan notları  ');
    expect(store.get().documents[0]?.title).toBe('Kovan notları');
    store.renameDocument(a.id, '   ');
    expect(store.get().documents[0]?.title).toBe('Kovan notları');
  });

  it('removes and replaces documents', () => {
    const store = createWorkspaceStore(REGISTRIES);
    const a = doc('Arılar kovanda yaşar.', 'Arılar');
    const b = doc('Bal ilkbaharda süzülür.', 'Bal', [a]);
    store.addDocuments([a, b]);
    store.removeDocument(a.id);
    expect(store.get().documents.map((d) => d.id)).toEqual([b.id]);
    store.replaceDocuments([a]);
    expect(store.get().documents.map((d) => d.id)).toEqual([a.id]);
  });

  it('stores the pipeline settings', () => {
    const store = createWorkspaceStore(REGISTRIES);
    const config = resolveConfig(REGISTRIES, { chunker: { id: 'fixed-size' }, k: 3 });
    store.setConfig(config);
    expect(createWorkspaceStore(REGISTRIES).get().config).toEqual(config);
  });

  it('reset removes everything the page stored', () => {
    const store = createWorkspaceStore(REGISTRIES);
    store.addDocuments([doc('Arılar kovanda yaşar.', 'Arılar')]);
    store.ask('kovan');
    store.setConfig(resolveConfig(REGISTRIES, { k: 2 }));
    store.reset();
    expect(storage.getItem(STORAGE_KEYS.workspace)).toBeNull();
    expect(store.get().config).toEqual(store.defaults);
    expect(store.get().documents).toEqual([]);
  });

  it('reports when the browser refuses to store a change, and keeps the change in memory', () => {
    const store = createWorkspaceStore(REGISTRIES);
    storage.failWrites = true;
    store.ask('kovan');
    expect(store.get().persisted).toBe(false);
    expect(store.get().query).toBe('kovan');
  });

  it('recovers from corrupt or hostile stored data', () => {
    storage.setItem(STORAGE_KEYS.workspace, '{not json');
    expect(createWorkspaceStore(REGISTRIES).get().documents).toEqual([]);

    storage.setItem(
      STORAGE_KEYS.workspace,
      JSON.stringify({ documents: 'nope', query: 42, history: ['ok', 7, null, 'iyi'], config: { k: -9, chunker: { id: 'missing' } } }),
    );
    const state = createWorkspaceStore(REGISTRIES).get();
    expect(state.documents).toEqual([]);
    expect(state.query).toBe('');
    expect(state.history).toEqual(['ok', 'iyi']);
    expect(state.config).toEqual(resolveConfig(REGISTRIES, { k: -9, chunker: { id: 'missing' } }));
  });

  it('works when localStorage is not available at all', () => {
    vi.stubGlobal('localStorage', undefined);
    const store = createWorkspaceStore(REGISTRIES);
    store.ask('kovan');
    expect(store.get().query).toBe('kovan');
    expect(store.get().persisted).toBe(false);
  });
});
