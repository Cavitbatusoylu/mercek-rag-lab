import { useState } from 'react';
import { describeChunk, formatPercentPair } from '../../../core/pipeline/format';
import { coverage } from '../../../core/pipeline/relevance';
import type { QueryTrace, QuestionTrace } from '../../../core/pipeline/trace';
import type { Chunk, SourceDocument } from '../../../core/types';
import { SOURCES } from '../../../data/sources';
import { Button } from '../../../ui/Button';
import { describeConfig } from '../../describe';
import { formatInteger } from '../../format';
import { REGISTRIES } from '../../runs';
import { RevealChunkButton, Stat, StageHeader, StatList } from '../parts';

const PAGE_SIZE = 12;
const ALL = '__all__';

interface EvidenceOverlap {
  readonly index: number;
  readonly share: number;
}

function overlaps(chunk: Chunk, questionTrace: QuestionTrace | null): EvidenceOverlap[] {
  if (!questionTrace) return [];
  return questionTrace.question.evidence.flatMap((span, index) => {
    const share = coverage(chunk, span);
    return share > 0 ? [{ index, share }] : [];
  });
}

export function ChunkingView({
  trace,
  questionTrace,
  sources = SOURCES,
}: {
  trace: Pick<QueryTrace, 'corpus' | 'config'>;
  questionTrace: QuestionTrace | null;
  /** The documents the trace was run on; the bundled samples by default. */
  sources?: readonly SourceDocument[];
}) {
  const { chunking } = trace.corpus;
  const chunks = chunking.output.chunks;
  const [sourceFilter, setSourceFilter] = useState(ALL);
  const [onlyEvidence, setOnlyEvidence] = useState(false);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const minCoverage = trace.config.minCoverage;
  const hasEvidence = (questionTrace?.question.evidence.length ?? 0) > 0;

  const lengths = chunks.map((chunk) => chunk.text.length);
  const average = lengths.length ? lengths.reduce((a, b) => a + b, 0) / lengths.length : 0;
  const filtered = chunks.filter(
    (chunk) =>
      (sourceFilter === ALL || chunk.metadata.sourceId === sourceFilter) &&
      (!onlyEvidence || overlaps(chunk, questionTrace).length > 0),
  );
  const params = describeConfig(REGISTRIES, trace.config).chunker.params;

  return (
    <div className="space-y-6">
      <StageHeader title="Parçalama" stage="chunking" component={chunking.component} durationMs={chunking.durationMs}>
        <p>
          Getirimin birimi parçadır: sistem bütün bir belgeyi değil, bu parçaları bulur ve sunar. Bir kanıt iki parçaya
          bölünürse hiçbir parça onu yeterince kapsamaz ve kanıt “kesilmiş” olur.
        </p>
      </StageHeader>

      <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {params.map((param) => (
          <div key={param.key} className="flex gap-1.5">
            <dt className="text-ink-muted">{param.label}:</dt>
            <dd className="font-medium">{param.value}</dd>
          </div>
        ))}
      </dl>

      <StatList>
        <Stat label="Toplam parça" value={formatInteger(chunks.length)} />
        {sources.map((source) => (
          <Stat key={source.id} label={source.title} value={formatInteger(chunking.output.chunksPerSource[source.id] ?? 0)} />
        ))}
      </StatList>
      <p className="text-sm text-ink-muted">
        Ortalama parça uzunluğu {formatInteger(Math.round(average))} karakter; en kısa {formatInteger(lengths.length ? Math.min(...lengths) : 0)}, en
        uzun {formatInteger(lengths.length ? Math.max(...lengths) : 0)}.
      </p>

      <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
        <div className="space-y-1.5">
          <label htmlFor="chunk-source-filter" className="block text-sm">
            Kaynak
          </label>
          <select
            id="chunk-source-filter"
            value={sourceFilter}
            onChange={(event) => {
              setSourceFilter(event.currentTarget.value);
              setVisible(PAGE_SIZE);
            }}
            className="h-9 rounded-md border border-line-strong bg-raised px-2 text-sm"
          >
            <option value={ALL}>Tüm kaynaklar</option>
            {sources.map((source) => (
              <option key={source.id} value={source.id}>
                {source.title}
              </option>
            ))}
          </select>
        </div>
        {hasEvidence && (
          <label className="flex h-9 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={onlyEvidence}
              onChange={(event) => {
                setOnlyEvidence(event.currentTarget.checked);
                setVisible(PAGE_SIZE);
              }}
              className="size-4 accent-(--mk-accent)"
            />
            Yalnızca bu sorunun kanıtıyla örtüşen parçalar
          </label>
        )}
      </div>

      <p className="text-sm text-ink-muted" aria-live="polite">
        {formatInteger(filtered.length)} parça gösteriliyor
        {filtered.length > visible ? ` (ilk ${formatInteger(visible)})` : ''}.
      </p>

      <ol className="space-y-3">
        {filtered.slice(0, visible).map((chunk) => {
          const found = overlaps(chunk, questionTrace);
          return (
            <li key={chunk.id} className="space-y-2 rounded-md border border-line bg-raised p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
                  <span className="font-mono text-xs">{chunk.id}</span>
                  <span className="text-ink-muted">{describeChunk(chunk)}</span>
                  <span className="text-ink-muted">{formatInteger(chunk.text.length)} karakter</span>
                  {chunk.metadata.location.section ? (
                    <span className="text-ink-muted">{chunk.metadata.location.section}</span>
                  ) : null}
                </span>
                <RevealChunkButton chunk={chunk} />
              </div>
              {found.length > 0 && (
                <ul className="flex flex-wrap gap-1.5">
                  {found.map(({ index, share }) => (
                    <li
                      key={index}
                      className={
                        'rounded-sm px-1.5 py-px text-xs font-medium ' +
                        (share >= minCoverage ? 'bg-success-soft text-success' : 'bg-warning-soft text-warning')
                      }
                    >
                      {index + 1}. kanıtın {formatPercentPair(share, minCoverage)[0]} kadarını içeriyor
                      {share >= minCoverage ? '' : ' (yetersiz)'}
                    </li>
                  ))}
                </ul>
              )}
              {chunk.contextPrefix ? (
                <p className="text-xs text-ink-muted">
                  Bağlam ön eki (dizine eklenir, kaynakta yer almaz): <span className="text-ink">{chunk.contextPrefix}</span>
                </p>
              ) : null}
              <p className="line-clamp-4 text-sm whitespace-pre-wrap">{chunk.text}</p>
            </li>
          );
        })}
      </ol>
      {filtered.length > visible && (
        <Button size="sm" onClick={() => setVisible((count) => count + PAGE_SIZE * 2)}>
          Daha fazla göster
        </Button>
      )}
    </div>
  );
}
