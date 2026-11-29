import { useState, type ReactNode } from 'react';
import type { PreparedCorpus } from '../../core/pipeline/pipeline';
import { formatScore } from '../../core/pipeline/format';
import type { QueryTrace } from '../../core/pipeline/trace';
import type { SourceDocument } from '../../core/types';
import { formatDecimal, formatDuration, formatInteger } from '../../lab/format';
import { StageTitleShown, Stat, StatList, TableScroll, TD, TH } from '../../lab/ui/parts';
import { ChunkingView } from '../../lab/ui/stages/ChunkingView';
import { LoadingView } from '../../lab/ui/stages/LoadingView';
import { RankingView } from '../../lab/ui/stages/RankingView';
import { RetrievalView } from '../../lab/ui/stages/RetrievalView';
import { ImplementationBadge } from '../../ui/ImplementationBadge';
import type { WorkspaceDocument } from '../documents';
import { queryTermStats } from '../run';
import { ColumnHeading } from './parts';

type StageId = 'loading' | 'chunking' | 'indexing' | 'query' | 'retrieval' | 'ranking' | 'generation';

interface StagesPanelProps {
  documents: readonly WorkspaceDocument[];
  sources: readonly SourceDocument[];
  corpus: PreparedCorpus | null;
  trace: QueryTrace | null;
}

export function StagesPanel({ documents, sources, corpus, trace }: StagesPanelProps) {
  const [open, setOpen] = useState<ReadonlySet<StageId>>(() => new Set<StageId>(trace ? ['retrieval'] : ['loading']));
  const toggle = (id: StageId) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  if (!corpus) {
    return (
      <div className="space-y-6 p-4 md:p-6">
        <ColumnHeading step={2} title="Aşamalar" lead="Belgelerin boru hattının her aşamasından nasıl geçtiğini burada adım adım izlersin." />
        <ol className="space-y-2">
          {STAGE_TITLES.map(([id, title], index) => (
            <li key={id} className="flex items-center gap-3 rounded-md border border-dashed border-line px-3 py-2.5 text-sm text-ink-muted">
              <StageNumber n={index + 1} muted />
              {title}
            </li>
          ))}
        </ol>
        <p className="rounded-md bg-sunken px-3 py-2 text-sm">Başlamak için soldan bir belge ekle ya da örnek projeyi yükle.</p>
      </div>
    );
  }

  const { loading, chunking, indexing } = corpus.trace;
  const chunks = chunking.output.chunks;
  const characters = documents.reduce((sum, document) => sum + document.text.length, 0);
  const average = chunks.length ? chunks.reduce((sum, chunk) => sum + chunk.text.length, 0) / chunks.length : 0;
  const stats = indexing.output.stats;
  const corpusView = { corpus: corpus.trace, config: corpus.config };
  const termStats = trace ? queryTermStats(trace) : [];
  const unmatched = termStats.filter((term) => term.documentFrequency === 0).length;
  const waiting = 'Soru bekleniyor';

  const stages: StageSpec[] = [
    {
      id: 'loading',
      title: 'Yükleme',
      summary: `${formatInteger(documents.length)} belge · ${formatInteger(characters)} karakter`,
      durationMs: loading.durationMs,
      body: (
        <>
          <LoadingView trace={corpusView} />
          <NormalisationTable documents={documents} />
        </>
      ),
    },
    {
      id: 'chunking',
      title: 'Parçalama',
      summary: `${formatInteger(chunks.length)} parça · ortalama ${formatInteger(Math.round(average))} karakter`,
      durationMs: chunking.durationMs,
      body: <ChunkingView trace={corpusView} questionTrace={null} sources={sources} />,
    },
    {
      id: 'indexing',
      title: 'Dizinleme',
      summary: stats ? `${formatInteger(stats.vocabularySize)} farklı terim` : `${formatInteger(indexing.output.indexedChunks)} parça`,
      durationMs: indexing.durationMs,
      body: (
        <div className="space-y-4">
          <p className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
            <span className="text-ink">{indexing.component?.label}</span>
            {indexing.component && <ImplementationBadge kind={indexing.component.implementation} />}
            <span>Ölçülen süre: {formatDuration(indexing.durationMs)}</span>
          </p>
          <p className="text-sm text-ink-muted">
            Her parça sözcüklere ayrılır ve ayarlardaki analizden geçer (küçük harf, isteğe bağlı aksan katlama ve ek kırpma).
            Ortaya çıkan terimlerin her parçada kaç kez geçtiği ve kaç parçada geçtiği bir kez sayılıp dizine yazılır. Sorgular
            bu dizinde aranır; belgeler her soruda yeniden okunmaz.
          </p>
          {stats && (
            <StatList>
              <Stat label="Dizindeki parça" value={formatInteger(stats.documents)} />
              <Stat label="Farklı terim (sözlük)" value={formatInteger(stats.vocabularySize)} />
              <Stat label="Parça başına ortalama terim" value={formatDecimal(Number(stats.averageTerms.toFixed(1)))} />
            </StatList>
          )}
        </div>
      ),
    },
    {
      id: 'query',
      title: 'Sorgu analizi',
      summary: trace ? `${formatInteger(termStats.length)} terim${unmatched ? ` · ${formatInteger(unmatched)} eşleşmeyen` : ''}` : waiting,
      durationMs: null,
      body: trace ? <QueryTerms trace={trace} /> : <Waiting />,
    },
    {
      id: 'retrieval',
      title: 'Getirim',
      summary: trace ? `${formatInteger(trace.retrieval.output.candidates.length)} aday` : waiting,
      durationMs: trace?.retrieval.durationMs ?? null,
      body: trace ? <RetrievalView trace={trace} questionTrace={null} /> : <Waiting />,
    },
    {
      id: 'ranking',
      title: 'Sıralama ve karar',
      summary: trace
        ? trace.ranking.output.abstained
          ? 'Yeterli bilgi yok'
          : `${formatInteger(trace.ranking.output.presented.length)} parça sunuldu`
        : waiting,
      durationMs: trace?.ranking.durationMs ?? null,
      body: trace ? <RankingView trace={trace} questionTrace={null} /> : <Waiting />,
    },
    {
      id: 'generation',
      title: 'Yanıt üretimi',
      summary: 'v0.1’de yok',
      durationMs: null,
      body: (
        <p className="text-sm text-ink-muted">
          Tam bir RAG sisteminde sunulan parçalar soruyla birlikte bir isteme yerleştirilir ve bir dil modeli cevabı yazar.
          Mercek v0.1’de dil modeli yoktur: istem gerçekten bu parçalardan kurulur ve sağdaki çıktılar sütununda gösterilir,
          ama hiçbir yere gönderilmez.
        </p>
      ),
    },
  ];

  return (
    <div className="space-y-5 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <ColumnHeading step={2} title="Aşamalar" lead="Her aşamanın girdisi, çıktısı, kullanılan bileşen ve ölçülen süre. Bir aşamaya tıklayıp ayrıntısını aç." />
        <div className="flex gap-3 text-sm">
          <button type="button" onClick={() => setOpen(new Set(stages.map((s) => s.id)))} className="rounded-sm text-accent underline underline-offset-2">
            Tümünü aç
          </button>
          <button type="button" onClick={() => setOpen(new Set())} className="rounded-sm text-accent underline underline-offset-2">
            Tümünü kapat
          </button>
        </div>
      </div>
      <StageTitleShown.Provider value={true}>
        <ol className="relative space-y-3 before:absolute before:top-4 before:bottom-4 before:left-[1.4rem] before:w-px before:bg-line">
          {stages.map((stage, index) => (
            <StageItem key={stage.id} n={index + 1} stage={stage} expanded={open.has(stage.id)} onToggle={() => toggle(stage.id)} />
          ))}
        </ol>
      </StageTitleShown.Provider>
    </div>
  );
}

const STAGE_TITLES: readonly (readonly [StageId, string])[] = [
  ['loading', 'Yükleme'],
  ['chunking', 'Parçalama'],
  ['indexing', 'Dizinleme'],
  ['query', 'Sorgu analizi'],
  ['retrieval', 'Getirim'],
  ['ranking', 'Sıralama ve karar'],
  ['generation', 'Yanıt üretimi'],
];

interface StageSpec {
  readonly id: StageId;
  readonly title: string;
  readonly summary: string;
  readonly durationMs: number | null;
  readonly body: ReactNode;
}

function StageNumber({ n, muted = false }: { n: number; muted?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={
        'relative z-10 grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold tabular-nums ' +
        (muted ? 'border-line bg-surface text-ink-muted' : 'border-iris bg-iris-soft text-iris')
      }
    >
      {n}
    </span>
  );
}

function StageItem({ n, stage, expanded, onToggle }: { n: number; stage: StageSpec; expanded: boolean; onToggle: () => void }) {
  const bodyId = `workspace-stage-${stage.id}`;
  return (
    <li className="relative">
      <h3>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={bodyId}
          onClick={onToggle}
          className={
            'flex w-full items-center gap-3 rounded-md border px-3 py-2.5 text-left transition-colors ' +
            (expanded ? 'border-line-strong bg-raised shadow-card' : 'border-line bg-surface hover:bg-sunken')
          }
        >
          <StageNumber n={n} />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">{stage.title}</span>
            <span className="block truncate text-xs text-ink-muted">{stage.summary}</span>
          </span>
          {stage.durationMs !== null && <span className="shrink-0 text-xs text-ink-muted tabular-nums">{formatDuration(stage.durationMs)}</span>}
          <span aria-hidden="true" className={'shrink-0 text-ink-muted transition-transform ' + (expanded ? 'rotate-90' : '')}>
            ›
          </span>
        </button>
      </h3>
      {expanded && (
        <div id={bodyId} className="mt-2 ml-10 min-w-0 rounded-md border border-line bg-raised p-4 text-sm">
          {stage.body}
        </div>
      )}
    </li>
  );
}

function Waiting() {
  return <p className="text-sm text-ink-muted">Bu aşama bir soru çalıştırıldığında hesaplanır. Soldaki soru kutusunu kullan.</p>;
}

function NormalisationTable({ documents }: { documents: readonly WorkspaceDocument[] }) {
  const changed = documents.filter((d) => d.normalisation.removedBom || d.normalisation.lineEndingsFixed > 0 || d.normalisation.nfcChanged);
  return (
    <div className="mt-5 space-y-2">
      <h4 className="text-sm font-semibold">Standart biçime getirme</h4>
      {changed.length === 0 ? (
        <p className="text-sm text-ink-muted">Hiçbir belgede değişiklik gerekmedi: BOM yok, satır sonları zaten LF, Unicode zaten NFC.</p>
      ) : (
        <ul className="space-y-1 text-sm">
          {changed.map((document) => (
            <li key={document.id}>
              <span className="font-medium">{document.title}:</span>{' '}
              {[
                document.normalisation.removedBom && 'BOM kaldırıldı',
                document.normalisation.lineEndingsFixed > 0 && `${formatInteger(document.normalisation.lineEndingsFixed)} satır sonu LF yapıldı`,
                document.normalisation.nfcChanged && 'Unicode NFC’ye çevrildi',
              ]
                .filter(Boolean)
                .join(', ')}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function QueryTerms({ trace }: { trace: QueryTrace }) {
  const terms = queryTermStats(trace);
  const total = trace.corpus.indexing.output.indexedChunks;
  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-muted">
        Soru, parçalarla aynı analizden geçer. Her terimin kaç parçada geçtiği ve BM25 idf değeri aşağıda. idf, terim ne kadar
        az parçada geçiyorsa o kadar yüksektir: nadir terim, eşleştiği parçaya daha çok puan kazandırır. Hiçbir parçada
        geçmeyen terim skora katkı yapmaz.
      </p>
      <p className="text-sm">“{trace.query}”</p>
      {terms.length === 0 ? (
        <p className="text-sm text-ink-muted">Sorudan hiç terim çıkmadı.</p>
      ) : (
        <TableScroll label="Sorgu terimleri">
          <table className="w-full text-sm">
            <thead className="bg-surface">
              <tr>
                <th scope="col" className={TH}>Terim</th>
                <th scope="col" className={`${TH} text-right`}>Geçtiği parça</th>
                <th scope="col" className={`${TH} text-right`}>idf</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {terms.map((term) => (
                <tr key={term.term} className={term.documentFrequency === 0 ? 'text-ink-muted' : ''}>
                  <td className={`${TD} font-mono`}>{term.term}</td>
                  <td className={`${TD} text-right tabular-nums`}>
                    {formatInteger(term.documentFrequency)} / {formatInteger(total)}
                  </td>
                  <td className={`${TD} text-right tabular-nums`}>{term.idf === null ? 'eşleşme yok' : formatScore(term.idf)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      )}
    </div>
  );
}
