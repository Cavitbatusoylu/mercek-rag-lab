import { afterEach, describe, expect, it, vi } from 'vitest';
import indexHtml from '../../index.html?raw';
import { readStorage, STORAGE_KEYS, writeStorage } from './storage';

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => void data.set(key, String(value)),
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('storage', () => {
  it('index.html pre-paint script uses the same theme key', () => {
    expect(indexHtml).toContain(`'${STORAGE_KEYS.theme}'`);
  });

  it('reads back what it wrote', () => {
    vi.stubGlobal('localStorage', memoryStorage());
    expect(writeStorage(STORAGE_KEYS.theme, 'dark')).toBe(true);
    expect(readStorage(STORAGE_KEYS.theme)).toBe('dark');
  });

  it('degrades gracefully when storage is missing', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(readStorage(STORAGE_KEYS.theme)).toBeNull();
    expect(writeStorage(STORAGE_KEYS.theme, 'dark')).toBe(false);
  });

  it('degrades gracefully when storage throws (blocked site data, quota)', () => {
    const throwing = memoryStorage();
    throwing.getItem = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
    throwing.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
    vi.stubGlobal('localStorage', throwing);
    expect(readStorage(STORAGE_KEYS.theme)).toBeNull();
    expect(writeStorage(STORAGE_KEYS.theme, 'dark')).toBe(false);
  });
});
