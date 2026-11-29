import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { NAVIGATION } from '../../app/navigation';
import { formatHash } from '../../lib/router/hash';
import { Button } from '../../ui/Button';
import { lessonProgress, markExerciseSolved, resetProgress, setLessonCompleted, useProgress } from '../progress';

export const LINK = 'rounded-sm font-medium text-accent underline decoration-1 underline-offset-2 hover:decoration-2';

export function LessonLink({ path, children }: { path: string; children: ReactNode }) {
  return (
    <a href={formatHash(path)} className={LINK}>
      {children}
    </a>
  );
}

export function KeyPoints({ points }: { points: readonly ReactNode[] }) {
  return (
    <ul className="space-y-2 rounded-md border-l-2 border-accent bg-surface px-5 py-4">
      {points.map((point, index) => (
        <li key={index} className="flex gap-2">
          <span aria-hidden="true" className="select-none text-accent">
            ●
          </span>
          <span>{point}</span>
        </li>
      ))}
    </ul>
  );
}

export interface ExerciseOption {
  readonly id: string;
  readonly label: string;
}

interface ExerciseProps {
  lessonId: string;
  id: string;
  prompt: ReactNode;
  options: readonly ExerciseOption[];
  correctId: string;
  /** Shown after a correct answer. */
  explanation: ReactNode;
  /** Shown after a wrong answer; it should help, not give the answer away. */
  hint: ReactNode;
}

/** Multiple choice with immediate feedback. A correct answer is recorded in the lesson progress. */
export function Exercise({ lessonId, id, prompt, options, correctId, explanation, hint }: ExerciseProps) {
  const groupId = useId();
  const { state, resets } = useProgress();
  const solvedBefore = lessonProgress(state, lessonId).solved.includes(id);
  const [choice, setChoice] = useState<string | null>(null);
  const [checked, setChecked] = useState<string | null>(null);
  // Set when “Cevabı kontrol et” is pressed with nothing chosen, so the button never looks dead.
  const [needsChoice, setNeedsChoice] = useState(false);

  // After "İlerlemeyi sıfırla" the exercise starts over, so it cannot keep saying "Doğru".
  useEffect(() => {
    setChoice(null);
    setChecked(null);
    setNeedsChoice(false);
  }, [resets]);
  const correct = checked !== null && checked === correctId;

  return (
    <form
      className="space-y-4 rounded-md border border-line bg-raised p-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (choice === null) {
          setNeedsChoice(true);
          return;
        }
        setChecked(choice);
        if (choice === correctId) markExerciseSolved(lessonId, id);
      }}
    >
      <fieldset className="space-y-3">
        <legend className="mb-3 font-medium">{prompt}</legend>
        {options.map((option) => {
          const optionId = `${groupId}-${option.id}`;
          return (
            <label key={option.id} htmlFor={optionId} className="flex cursor-pointer items-start gap-2.5 rounded-md px-2 py-1.5 hover:bg-sunken">
              <input
                id={optionId}
                type="radio"
                name={groupId}
                value={option.id}
                checked={choice === option.id}
                onChange={() => {
                  setChoice(option.id);
                  setChecked(null);
                  setNeedsChoice(false);
                }}
                className="mt-1 size-4 shrink-0 accent-(--mk-accent)"
              />
              <span>{option.label}</span>
            </label>
          );
        })}
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" variant="primary">
          Cevabı kontrol et
        </Button>
        {solvedBefore && checked === null && <span className="text-sm text-success">Bu soruyu daha önce doğru cevapladın.</span>}
      </div>
      <div role="status" aria-live="polite">
        {needsChoice && checked === null && (
          <p className="rounded-md bg-sunken px-3 py-2 text-sm">Önce yukarıdaki seçeneklerden birini işaretle.</p>
        )}
        {checked !== null &&
          (correct ? (
            <div className="space-y-1 rounded-md bg-success-soft px-3 py-2 text-sm">
              <p className="font-medium text-success">Doğru.</p>
              <div className="text-ink">{explanation}</div>
            </div>
          ) : (
            <div className="space-y-1 rounded-md bg-warning-soft px-3 py-2 text-sm">
              <p className="font-medium text-warning">Bu değil. Bir daha dene.</p>
              <div className="text-ink">{hint}</div>
            </div>
          ))}
      </div>
    </form>
  );
}

const LESSON_COUNT = NAVIGATION.flatMap((group) => group.items).filter((item) => item.lessonId !== undefined).length;

/** Completion toggle, with an honest note about where progress is kept. */
export function LessonProgressPanel({ lessonId, exerciseIds }: { lessonId: string; exerciseIds: readonly string[] }) {
  const { state, persisted } = useProgress();
  const progress = lessonProgress(state, lessonId);
  const solved = exerciseIds.filter((id) => progress.solved.includes(id)).length;
  const [confirmReset, setConfirmReset] = useState(false);
  const resetButton = useRef<HTMLButtonElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  // Focus follows the buttons that replace each other, so keyboard users are never dropped on <body>.
  const focusNext = useRef<'confirm' | 'reset' | null>(null);
  useEffect(() => {
    if (focusNext.current === 'confirm') confirmButton.current?.focus();
    if (focusNext.current === 'reset') resetButton.current?.focus();
    focusNext.current = null;
  }, [confirmReset]);
  const openConfirm = (open: boolean) => {
    focusNext.current = open ? 'confirm' : 'reset';
    setConfirmReset(open);
  };

  return (
    <section aria-labelledby={`${lessonId}-progress`} className="space-y-3 rounded-lg border border-line bg-surface p-5">
      <h2 id={`${lessonId}-progress`} className="text-lg font-semibold">
        İlerleme
      </h2>
      <p className="text-sm">
        Alıştırmalar: {solved}/{exerciseIds.length} doğru cevaplandı. Ders {progress.completed ? 'tamamlandı olarak işaretli.' : 'henüz tamamlanmadı.'}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant={progress.completed ? 'secondary' : 'primary'} onClick={() => setLessonCompleted(lessonId, !progress.completed)}>
          {progress.completed ? 'Tamamlandı işaretini kaldır' : 'Dersi tamamlandı olarak işaretle'}
        </Button>
        {confirmReset ? (
          <>
            <Button
              ref={confirmButton}
              size="sm"
              variant="secondary"
              aria-describedby={`${lessonId}-reset-question`}
              onClick={() => {
                resetProgress();
                openConfirm(false);
              }}
            >
              Evet, tüm ilerlemeyi sil
            </Button>
            <Button size="sm" variant="ghost" onClick={() => openConfirm(false)}>
              Vazgeç
            </Button>
          </>
        ) : (
          <Button ref={resetButton} size="sm" variant="ghost" onClick={() => openConfirm(true)}>
            İlerlemeyi sıfırla
          </Button>
        )}
      </div>
      <p id={`${lessonId}-reset-question`} role="status" className="text-sm">
        {confirmReset ? `${LESSON_COUNT} dersin ilerlemesi silinsin mi? Bu geri alınamaz.` : ''}
      </p>
      <p className="text-xs text-ink-muted">
        İlerlemen yalnızca bu tarayıcıda, localStorage içinde saklanır. Hesap ya da sunucu yoktur; başka bir cihazda ya da
        tarayıcı verilerini sildikten sonra görünmez. Sıfırlama, {LESSON_COUNT} dersin ilerlemesini birlikte siler.
      </p>
      {!persisted && (
        <p role="status" className="rounded-md bg-warning-soft px-3 py-2 text-sm text-warning">
          Tarayıcı localStorage’a yazmaya izin vermedi. İlerlemen bu ziyaret boyunca geçerli, sayfayı yenilediğinde kaybolur.
        </p>
      )}
    </section>
  );
}

export function LessonSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-4">
      <h2 id={id} className="text-xl font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}
