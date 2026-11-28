import { useSyncExternalStore } from 'react';
import { readStorage, removeStorage, STORAGE_KEYS, writeStorage } from '../lib/storage';

/**
 * Lesson progress. It lives only in this browser's localStorage (no
 * account, no server). If storage is unavailable the progress still works
 * for the current visit, and `persisted` tells the UI to say it will be lost.
 */

export interface LessonProgress {
  readonly completed: boolean;
  /** Ids of exercises answered correctly at least once. */
  readonly solved: readonly string[];
}

export interface ProgressState {
  readonly lessons: Readonly<Record<string, LessonProgress>>;
}

export interface ProgressSnapshot {
  readonly state: ProgressState;
  /** False when the last change could not be written to localStorage. */
  readonly persisted: boolean;
  /** Increases on every reset, so views holding local answer state can clear it. */
  readonly resets: number;
}

const EMPTY: ProgressState = { lessons: {} };
const VERSION = 1;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Never throws: unknown or damaged data becomes empty progress. */
export function parseProgress(raw: string | null): ProgressState {
  if (raw === null) return EMPTY;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return EMPTY;
  }
  if (!isRecord(data) || data.version !== VERSION || !isRecord(data.lessons)) return EMPTY;
  const lessons: Record<string, LessonProgress> = {};
  for (const [id, value] of Object.entries(data.lessons)) {
    if (!isRecord(value)) continue;
    const solved = Array.isArray(value.solved) ? value.solved.filter((item): item is string => typeof item === 'string') : [];
    lessons[id] = { completed: value.completed === true, solved: [...new Set(solved)] };
  }
  return { lessons };
}

export function serializeProgress(state: ProgressState): string {
  return JSON.stringify({ version: VERSION, lessons: state.lessons });
}

export function lessonProgress(state: ProgressState, lessonId: string): LessonProgress {
  return state.lessons[lessonId] ?? { completed: false, solved: [] };
}

let snapshot: ProgressSnapshot | null = null;
const listeners = new Set<() => void>();

let resets = 0;

function emit() {
  for (const listener of listeners) listener();
}

function current(): ProgressSnapshot {
  snapshot ??= { state: parseProgress(readStorage(STORAGE_KEYS.progress)), persisted: true, resets };
  return snapshot;
}

function commit(state: ProgressState): boolean {
  const persisted = writeStorage(STORAGE_KEYS.progress, serializeProgress(state));
  snapshot = { state, persisted, resets };
  emit();
  return persisted;
}

function updateLesson(lessonId: string, change: (lesson: LessonProgress) => LessonProgress): boolean {
  // Start from what is stored now, not from this tab's copy, so progress made
  // in another tab is not overwritten. Without storage, the in-memory copy is all there is.
  const stored = readStorage(STORAGE_KEYS.progress);
  const state = stored !== null ? parseProgress(stored) : current().state;
  return commit({ lessons: { ...state.lessons, [lessonId]: change(lessonProgress(state, lessonId)) } });
}

export function markExerciseSolved(lessonId: string, exerciseId: string): boolean {
  return updateLesson(lessonId, (lesson) =>
    lesson.solved.includes(exerciseId) ? lesson : { ...lesson, solved: [...lesson.solved, exerciseId] },
  );
}

export function setLessonCompleted(lessonId: string, completed: boolean): boolean {
  return updateLesson(lessonId, (lesson) => ({ ...lesson, completed }));
}

export function resetProgress(): boolean {
  const removed = removeStorage(STORAGE_KEYS.progress);
  resets += 1;
  snapshot = { state: EMPTY, persisted: removed, resets };
  emit();
  return removed;
}

/** Test hook: forget the in-memory copy so the next read comes from storage again. */
export function reloadProgressForTests(): void {
  snapshot = null;
}

export function getProgress(): ProgressSnapshot {
  return current();
}

/** Another tab changed the progress: drop this tab's copy and re-read. */
function onStorage(event: StorageEvent) {
  if (event.key !== STORAGE_KEYS.progress && event.key !== null) return;
  if (event.newValue === null) resets += 1;
  snapshot = null;
  emit();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0 && typeof window !== 'undefined') window.addEventListener('storage', onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
  };
}

export function useProgress(): ProgressSnapshot {
  return useSyncExternalStore(subscribe, current, current);
}
