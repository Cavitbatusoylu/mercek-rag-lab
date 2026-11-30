import { useState } from 'react';
import type { EvalQuestion } from '../../core/types';
import { EVAL_SET } from '../../data/evalSet';
import { Button } from '../../ui/Button';
import { TAG_LABEL } from '../copy';
import { MAX_QUERY_LENGTH, type LabQuery } from '../labState';

const FREE = '__free__';

interface QuestionPickerProps {
  value: LabQuery;
  onChange: (query: LabQuery) => void;
  /** The comparison works on evaluation questions only (metrics need known evidence). */
  allowFreeText?: boolean;
  idPrefix: string;
}

function QuestionDetails({ question }: { question: EvalQuestion }) {
  return (
    <div className="space-y-2 text-sm">
      <ul className="flex flex-wrap gap-1.5" aria-label="Sorunun sınadığı durumlar">
        {question.tags.map((tag) => (
          <li key={tag} className="rounded-sm border border-line px-1.5 py-px text-xs text-ink-muted">
            {TAG_LABEL[tag]}
          </li>
        ))}
      </ul>
      <p className="text-ink-muted">
        {question.answer ? (
          <>
            Elle yazılmış referans cevap: <span className="text-ink">{question.answer}</span> Sistemin kurduğu cevap,
            Yanıt üretimi aşamasında bu sorunun kanıtlarıyla karşılaştırılır.
          </>
        ) : (
          'Bu sorunun cevabı kaynaklarda yok. Doğru davranış “yeterli bilgi yok” demektir.'
        )}
      </p>
    </div>
  );
}

export function QuestionPicker({ value, onChange, allowFreeText = true, idPrefix }: QuestionPickerProps) {
  const [draft, setDraft] = useState(value.kind === 'free' ? value.text : '');
  const [writingDraft, setWriting] = useState(false);
  const writing = allowFreeText && (writingDraft || value.kind === 'free');
  const selectId = `${idPrefix}-question`;
  const inputId = `${idPrefix}-free-query`;
  const selected = value.kind === 'question' ? EVAL_SET.find((q) => q.id === value.questionId) : undefined;
  const answerable = EVAL_SET.filter((q) => q.answerable);
  const unanswerable = EVAL_SET.filter((q) => !q.answerable);
  const option = (q: EvalQuestion) => (
    <option key={q.id} value={q.id}>
      {q.id}: {q.question}
    </option>
  );

  return (
    <div className="space-y-3">
      <label htmlFor={selectId} className="block text-sm font-medium">
        Soru
      </label>
      <select
        id={selectId}
        value={writing ? FREE : value.kind === 'question' ? value.questionId : FREE}
        onChange={(event) => {
          const next = event.currentTarget.value;
          if (next === FREE) {
            setWriting(true);
            return;
          }
          setWriting(false);
          onChange({ kind: 'question', questionId: next });
        }}
        className="h-10 w-full rounded-md border border-line-strong bg-raised px-2 text-sm text-ink"
      >
        <optgroup label="Cevabı kaynaklarda olan sorular">{answerable.map(option)}</optgroup>
        <optgroup label="Cevabı kaynaklarda olmayan sorular">{unanswerable.map(option)}</optgroup>
        {allowFreeText && <option value={FREE}>Kendi sorumu yazacağım</option>}
      </select>

      {writing ? (
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            const text = draft.trim();
            if (text) onChange({ kind: 'free', text });
          }}
        >
          <label htmlFor={inputId} className="block text-sm">
            Sorun
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id={inputId}
              type="text"
              value={draft}
              maxLength={MAX_QUERY_LENGTH}
              onChange={(event) => setDraft(event.currentTarget.value)}
              placeholder="Örneğin: Varroa oranı en yüksek kovan hangisi?"
              className="h-10 min-w-0 flex-1 rounded-md border border-line-strong bg-raised px-3 text-sm text-ink placeholder:text-ink-muted"
            />
            <Button type="submit" variant="primary" disabled={draft.trim().length === 0}>
              Çalıştır
            </Button>
          </div>
          <p role="status" className="text-sm">
            {value.kind === 'free'
              ? `Çalıştırılan soru: “${value.text}”`
              : `Aşağıdaki sonuçlar hâlâ ${value.questionId} sorusuna ait; yeni soru “Çalıştır”a basınca çalışır.`}
          </p>
          <p className="text-xs text-ink-muted">
            Kendi sorunda getirim ve sıralama çalışır. Doğru kanıt bilinmediği için metrik ve teşhis hesaplanamaz.
          </p>
        </form>
      ) : selected ? (
        <QuestionDetails question={selected} />
      ) : null}
    </div>
  );
}
