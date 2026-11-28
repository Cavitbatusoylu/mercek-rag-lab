import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '../lib/storage';
import {
  getProgress,
  lessonProgress,
  markExerciseSolved,
  parseProgress,
  reloadProgressForTests,
  resetProgress,
  serializeProgress,
  setLessonCompleted,
} from './progress';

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

beforeEach(() => reloadProgressForTests());
afterEach(() => vi.unstubAllGlobals());

describe('parseProgress', () => {
  it('round-trips and ignores damaged or foreign data', () => {
    const state = { lessons: { rag: { completed: true, solved: ['a', 'b'] } } };
    expect(parseProgress(serializeProgress(state))).toEqual(state);
    expect(parseProgress(null)).toEqual({ lessons: {} });
    expect(parseProgress('{not json')).toEqual({ lessons: {} });
    expect(parseProgress('{"version":99,"lessons":{}}')).toEqual({ lessons: {} });
    expect(parseProgress('{"version":1,"lessons":{"x":{"completed":"yes","solved":[1,"e","e"]},"y":3}}')).toEqual({
      lessons: { x: { completed: false, solved: ['e'] } },
    });
  });
});

describe('progress store', () => {
  it('persists solved exercises and completion to localStorage', () => {
    const storage = memoryStorage();
    vi.stubGlobal('localStorage', storage);
    expect(markExerciseSolved('rag', 'ex1')).toBe(true);
    markExerciseSolved('rag', 'ex1');
    expect(setLessonCompleted('rag', true)).toBe(true);
    expect(lessonProgress(getProgress().state, 'rag')).toEqual({ completed: true, solved: ['ex1'] });
    reloadProgressForTests();
    expect(lessonProgress(getProgress().state, 'rag')).toEqual({ completed: true, solved: ['ex1'] });
    expect(storage.getItem(STORAGE_KEYS.progress)).toContain('"version":1');
  });

  it('keeps working for this visit when storage is blocked, and says so', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(markExerciseSolved('tokens', 'ex1')).toBe(false);
    expect(getProgress()).toMatchObject({ state: { lessons: { tokens: { completed: false, solved: ['ex1'] } } }, persisted: false });
  });

  it('does not overwrite progress written by another tab', () => {
    const storage = memoryStorage();
    vi.stubGlobal('localStorage', storage);
    getProgress(); // this tab reads an empty state
    storage.setItem(STORAGE_KEYS.progress, serializeProgress({ lessons: { rag: { completed: false, solved: ['x'] } } }));
    markExerciseSolved('rag', 'y');
    expect(lessonProgress(getProgress().state, 'rag').solved).toEqual(['x', 'y']);
  });

  it('resets everything', () => {
    const storage = memoryStorage();
    vi.stubGlobal('localStorage', storage);
    setLessonCompleted('rag', true);
    const before = getProgress().resets;
    expect(resetProgress()).toBe(true);
    expect(getProgress().resets).toBe(before + 1);
    expect(getProgress().state).toEqual({ lessons: {} });
    expect(storage.getItem(STORAGE_KEYS.progress)).toBeNull();
  });
});
