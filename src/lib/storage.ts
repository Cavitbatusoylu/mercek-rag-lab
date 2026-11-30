/**
 * Thin, failure-tolerant wrapper around localStorage.
 *
 * All persisted state lives only in the visitor's browser. Storage can be
 * unavailable (private mode, blocked site data, quota), so every access is
 * guarded and callers must work without it.
 */

/** Versioned keys. `theme` is duplicated in index.html's pre-paint script. */
export const STORAGE_KEYS = {
  theme: 'mercek:v1:theme',
  /** Lesson progress (completed lessons, solved exercises). */
  progress: 'mercek:v1:progress',
  /** Project workspace: the visitor's own documents, questions and settings. */
  workspace: 'mercek:v1:workspace',
  /** Whether the lab's plain-language stage guides are unfolded. */
  guides: 'mercek:v1:guides',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

function getStore(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function readStorage(key: StorageKey): string | null {
  try {
    return getStore()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** Returns false when the value could not be persisted. */
export function writeStorage(key: StorageKey, value: string): boolean {
  try {
    const store = getStore();
    if (!store) return false;
    store.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** Returns false when the value could not be removed. */
export function removeStorage(key: StorageKey): boolean {
  try {
    const store = getStore();
    if (!store) return false;
    store.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
