import { AnimatePresence, m } from 'motion/react';
import { useId, useRef, useState, type DragEvent } from 'react';
import type { SourceType } from '../../core/types';
import { SOURCES } from '../../data/sources';
import { formatInteger } from '../../lab/format';
import { ConfigForm } from '../../lab/ui/ConfigForm';
import { Button } from '../../ui/Button';
import { createDocument, titleFromText, LIMITS, type WorkspaceDocument } from '../documents';
import { ACCEPTED_EXTENSIONS, detectFormat, FORMAT_LABEL, htmlToMarkdown, importFile, isBinaryFormat } from '../importers';
import { workspaceMinScore, type WorkspaceState, type WorkspaceStore } from '../store';
import { Flash, SPRING } from './motion';
import { ColumnHeading, Section } from './parts';

interface Notice {
  readonly tone: 'info' | 'error';
  readonly text: string;
}

const FIELD = 'w-full rounded-md border border-line-strong bg-raised px-2.5 py-2 text-sm';

export function InputPanel({ store, state }: { store: WorkspaceStore; state: WorkspaceState }) {
  const [notices, setNoticeList] = useState<readonly Notice[]>([]);
  const [noticeBatch, setNoticeBatch] = useState(0);
  const setNotices = (next: readonly Notice[]) => {
    setNoticeList(next);
    setNoticeBatch((n) => n + 1);
  };
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const ids = useId();

  async function addFiles(files: readonly File[]) {
    const added: WorkspaceDocument[] = [];
    const messages: Notice[] = [];
    for (const file of files) {
      const format = detectFormat(file.name);
      if (!format) {
        messages.push({ tone: 'error', text: `${file.name}: desteklenmeyen biçim. Kabul edilenler: ${ACCEPTED_EXTENSIONS.join(', ')}.` });
        continue;
      }
      const binary = isBinaryFormat(format);
      if (file.size > (binary ? LIMITS.maxBinaryBytes : LIMITS.maxFileBytes)) {
        messages.push({ tone: 'error', text: `${file.name}: dosya ${binary ? '15' : '1'} MB sınırından büyük.` });
        continue;
      }
      setBusy(`${file.name} okunuyor (${FORMAT_LABEL[format]})…`);
      const imported = await importFile(file, format);
      if (!imported.ok) {
        messages.push({ tone: 'error', text: `${file.name}: ${imported.reason}` });
        continue;
      }
      const result = createDocument({ raw: imported.raw, type: imported.type, fileName: file.name }, [...store.get().documents, ...added]);
      if (result.ok) {
        added.push(result.document);
        if (format !== imported.type) messages.push({ tone: 'info', text: `${file.name}: ${FORMAT_LABEL[format]} metne çevrildi; başlıklar bölüm oldu.` });
      } else messages.push({ tone: 'error', text: `${file.name}: ${result.reason}` });
    }
    setBusy(null);
    if (added.length > 0) {
      store.addDocuments(added);
      messages.unshift({ tone: 'info', text: `${added.length} belge eklendi.` });
    }
    setNotices(messages);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void addFiles([...event.dataTransfer.files]);
  }

  function loadSample() {
    const documents: WorkspaceDocument[] = [];
    for (const source of SOURCES) {
      const result = createDocument({ raw: source.text, type: source.type, title: source.title, fileName: source.fileName }, documents);
      if (result.ok) documents.push(result.document);
    }
    store.replaceDocuments(documents);
    setNotices([{ tone: 'info', text: 'Örnek proje yüklendi: arıcılık konulu üç belge.' }]);
  }

  return (
    <div className="space-y-7 p-4 md:p-5">
      <ColumnHeading step={1} title="Girdi" lead="Belgelerini ekle, sorunu yaz. Her şey bu tarayıcıda işlenir; hiçbir dosya yüklenmez." />

      <Section title="Belge ekle">
        <PasteForm store={store} onNotice={(notice) => setNotices([notice])} />

        <p className="flex items-center gap-3 text-xs text-ink-muted" aria-hidden="true">
          <span className="h-px flex-1 bg-line" />
          ya da
          <span className="h-px flex-1 bg-line" />
        </p>

        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={
            'space-y-3 rounded-lg border-2 border-dashed p-4 text-center transition-[background-color,border-color,transform] duration-200 ' +
            (dragging ? 'scale-[1.02] border-accent bg-accent-soft' : 'border-line-strong bg-raised')
          }
        >
          <m.svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="mx-auto size-7 text-accent"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={dragging ? { y: [0, -5, 0] } : { y: 0 }}
            transition={dragging ? { duration: 0.8, repeat: Infinity, ease: 'easeInOut' } : SPRING}
          >
            <path d="M12 16V4M7 9l5-5 5 5" />
            <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
          </m.svg>
          <p className="text-sm font-medium">{dragging ? 'Bırak, ekleyelim' : 'Dosya yükle'}</p>
          <p className="text-sm">Dosyaları buraya bırak ya da seç</p>
          <p className="text-xs text-ink-muted">
            .txt, .md, .csv, .html, .docx, .pdf · metin dosyası başına 1 MB, Word/PDF başına 15 MB · en fazla {LIMITS.maxDocuments} belge
          </p>
          {busy && (
            <p role="status" className="text-xs text-accent">
              {busy}
            </p>
          )}
          <input
            ref={fileInput}
            id={`${ids}-file`}
            type="file"
            multiple
            accept={ACCEPTED_EXTENSIONS.join(',')}
            className="sr-only"
            onChange={(event) => {
              const files = [...(event.currentTarget.files ?? [])];
              event.currentTarget.value = '';
              void addFiles(files);
            }}
          />
          <Button size="sm" variant="primary" onClick={() => fileInput.current?.click()}>
            Dosya seç
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={loadSample}>
            Örnek projeyi yükle
          </Button>
        </div>

        <ul aria-live="polite" className="space-y-1">
          {notices.map((notice, index) => (
            <m.li
              key={`${noticeBatch}-${index}`}
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={notice.tone === 'error' ? { opacity: 1, y: 0, scale: 1, x: [0, -5, 5, -3, 3, 0] } : { opacity: 1, y: 0, scale: 1 }}
              transition={{ ...SPRING, delay: index * 0.04 }}
              className={'rounded-md px-2.5 py-1.5 text-sm ' + (notice.tone === 'error' ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success')}
            >
              {notice.text}
            </m.li>
          ))}
        </ul>
      </Section>

      <Section title="Belgeler" action={<Flash value={`${state.documents.length} belge`} className="text-xs text-ink-muted tabular-nums" />}>
        {state.documents.length === 0 ? (
          <p className="text-sm text-ink-muted">Henüz belge yok. Dosya ekle, metin yapıştır ya da örnek projeyi yükle.</p>
        ) : (
          <>
            <ul className="space-y-2">
              <AnimatePresence initial={false}>
                {state.documents.map((document, index) => (
                  <DocumentRow key={document.id} document={document} store={store} index={index} />
                ))}
              </AnimatePresence>
            </ul>
            <p className="text-xs text-ink-muted">
              Toplam {formatInteger(state.documents.reduce((sum, d) => sum + d.text.length, 0))} karakter.
            </p>
          </>
        )}
      </Section>

      <QuestionForm store={store} state={state} />

      <Section title="Ayarlar">
        <details className="group rounded-md border border-line">
          <summary className="cursor-pointer list-none rounded-md px-3 py-2 text-sm font-medium hover:bg-sunken">
            <span className="inline-block transition-transform group-open:rotate-90" aria-hidden="true">
              ›
            </span>{' '}
            Parçalama, getirim ve eşikler
          </summary>
          <div className="border-t border-line p-3">
            <ConfigForm
              config={state.config}
              defaults={store.defaults}
              idPrefix="workspace"
              minScoreFor={workspaceMinScore}
              onChange={(config) => store.setConfig(config)}
            />
          </div>
        </details>
      </Section>

      <Section title="Veriler">
        <p className="text-xs text-ink-muted">
          Belgeler, sorular ve ayarlar yalnızca bu tarayıcının yerel deposunda (localStorage) tutulur.
          {state.persisted ? '' : ' Tarayıcı kaydetmeye izin vermedi: sayfa yenilenince proje kaybolur.'}
        </p>
        <Button
          size="sm"
          variant="ghost"
          disabled={state.documents.length === 0 && state.history.length === 0 && state.query === ''}
          onClick={() => {
            store.reset();
            setNotices([{ tone: 'info', text: 'Proje temizlendi.' }]);
          }}
        >
          Projeyi temizle
        </Button>
      </Section>
    </div>
  );
}

type PasteFormat = SourceType | 'html';
const PASTE_FORMATS: readonly PasteFormat[] = ['text', 'markdown', 'csv', 'html'];

function PasteForm({ store, onNotice }: { store: WorkspaceStore; onNotice: (notice: Notice) => void }) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<PasteFormat>('text');
  const [text, setText] = useState('');
  const ids = useId();

  return (
    <form
      aria-labelledby={`${ids}-heading`}
      onSubmit={(event) => {
        event.preventDefault();
        const raw = type === 'html' ? htmlToMarkdown(text) : text;
        const result = createDocument(
          { raw, type: type === 'html' ? 'markdown' : type, title: title.trim() || titleFromText(raw) },
          store.get().documents,
        );
        if (!result.ok) {
          onNotice({ tone: 'error', text: result.reason });
          return;
        }
        store.addDocuments([result.document]);
        setTitle('');
        setText('');
        onNotice({ tone: 'info', text: `“${result.document.title}” eklendi.` });
      }}
      className="space-y-3 rounded-lg border border-line bg-raised p-3"
    >
      <p id={`${ids}-heading`} className="text-sm font-medium">
        Metin yaz
      </p>
      <div className="space-y-1">
        <label htmlFor={`${ids}-text`} className="block text-xs text-ink-muted">
          Metin
        </label>
        <textarea
          id={`${ids}-text`}
          value={text}
          onChange={(e) => setText(e.currentTarget.value)}
          rows={7}
          placeholder="Notlarını, bir makaleyi ya da herhangi bir metni buraya yaz veya yapıştır."
          className={FIELD}
        />
        <p className="text-right text-xs text-ink-muted tabular-nums">{formatInteger(text.length)} karakter</p>
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <div className="space-y-1">
          <label htmlFor={`${ids}-title`} className="block text-xs text-ink-muted">
            Başlık (isteğe bağlı)
          </label>
          <input
            id={`${ids}-title`}
            value={title}
            onChange={(e) => setTitle(e.currentTarget.value)}
            placeholder={text.trim() ? titleFromText(text) : 'İlk satırdan alınır'}
            className={FIELD}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor={`${ids}-type`} className="block text-xs text-ink-muted">
            Biçim
          </label>
          <select id={`${ids}-type`} value={type} onChange={(e) => setType(e.currentTarget.value as PasteFormat)} className={FIELD}>
            {PASTE_FORMATS.map((value) => (
              <option key={value} value={value}>
                {FORMAT_LABEL[value]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="text-xs text-ink-muted">
        Markdown seçersen # başlıkları bölüm olur; CSV seçersen ilk satır sütun adlarıdır. Web sayfası seçersen yapıştırdığın
        HTML kaynağı metne çevrilir (başlıklar bölüm olur, betikler ve stiller atılır).
      </p>
      <Button type="submit" size="sm" variant="primary">
        Belge olarak ekle
      </Button>
    </form>
  );
}

function DocumentRow({ document, store, index }: { document: WorkspaceDocument; store: WorkspaceStore; index: number }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(document.title);
  const ids = useId();
  return (
    <m.li
      layout
      initial={{ opacity: 0, x: -16, scale: 0.97 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 24, height: 0, marginTop: 0, paddingTop: 0, paddingBottom: 0, borderWidth: 0 }}
      transition={{ ...SPRING, delay: Math.min(index, 6) * 0.05 }}
      className="mk-lift relative space-y-1.5 overflow-hidden rounded-md border border-line bg-raised p-2.5 hover:shadow-card"
    >
      {editing ? (
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            store.renameDocument(document.id, title);
            setEditing(false);
          }}
        >
          <label htmlFor={`${ids}-rename`} className="sr-only">
            Yeni başlık
          </label>
          <input id={`${ids}-rename`} autoFocus value={title} onChange={(e) => setTitle(e.currentTarget.value)} className={FIELD} />
          <Button type="submit" size="sm" disabled={!title.trim()}>
            Kaydet
          </Button>
        </form>
      ) : (
        <p className="text-sm font-medium break-words">{document.title}</p>
      )}
      <p className="text-xs text-ink-muted">
        {FORMAT_LABEL[detectFormat(document.fileName) ?? document.type]} · {formatInteger(document.text.length)} karakter · <span className="font-mono">{document.fileName}</span>
      </p>
      <div className="flex gap-3 text-xs">
        {!editing && (
          <button
            type="button"
            onClick={() => {
              setTitle(document.title);
              setEditing(true);
            }}
            aria-label={`“${document.title}” belgesini yeniden adlandır`}
            className="rounded-sm text-accent underline underline-offset-2"
          >
            Yeniden adlandır
          </button>
        )}
        <button
          type="button"
          aria-label={`“${document.title}” belgesini kaldır`}
          onClick={() => store.removeDocument(document.id)}
          className="rounded-sm text-danger underline underline-offset-2"
        >
          Kaldır
        </button>
      </div>
    </m.li>
  );
}

function QuestionForm({ store, state }: { store: WorkspaceStore; state: WorkspaceState }) {
  const [draft, setDraft] = useState(state.query);
  const ids = useId();
  const disabled = state.documents.length === 0;
  // Explains a press that cannot run yet instead of leaving the button dead.
  const [problem, setProblem] = useState<string | null>(null);

  return (
    <Section title="Soru">
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (disabled) {
            setProblem('Önce yukarıdan bir belge ekle: metin yaz, dosya yükle ya da örnek projeyi yükle.');
            return;
          }
          if (!draft.trim()) {
            setProblem('Önce bir soru yaz.');
            return;
          }
          setProblem(null);
          store.ask(draft);
        }}
      >
        <label htmlFor={`${ids}-question`} className="block text-xs text-ink-muted">
          Belgelerine ne sormak istiyorsun?
        </label>
        <textarea
          id={`${ids}-question`}
          value={draft}
          rows={3}
          onChange={(e) => {
            setDraft(e.currentTarget.value);
            setProblem(null);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder={disabled ? 'Önce bir belge ekle' : 'Örneğin: Varroa ile nasıl mücadele edilir?'}
          className={FIELD}
        />
        <div className="flex items-center gap-3">
          <Button type="submit" variant="primary" size="sm">
            Çalıştır
          </Button>
          <span className="text-xs text-ink-muted">Enter ile çalıştır, Shift+Enter ile yeni satır</span>
        </div>
        <p role="status" aria-live="polite" className={problem ? 'rounded-md bg-sunken px-2.5 py-1.5 text-sm' : 'sr-only'}>
          {problem}
        </p>
      </form>
      {state.history.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between">
            <h4 className="text-xs font-semibold text-ink-muted">Son sorular</h4>
            <button type="button" onClick={() => store.clearHistory()} className="rounded-sm text-xs text-accent underline underline-offset-2">
              Temizle
            </button>
          </div>
          <ul className="space-y-1">
            {state.history.map((question) => (
              <li key={question}>
                <button
                  type="button"
                  disabled={disabled}
                  aria-current={question === state.query ? 'true' : undefined}
                  onClick={() => {
                    setDraft(question);
                    store.ask(question);
                  }}
                  className={
                    'w-full rounded-md px-2 py-1.5 text-left text-sm disabled:opacity-50 ' +
                    (question === state.query ? 'bg-accent-soft font-medium' : 'hover:bg-sunken')
                  }
                >
                  {question}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}
