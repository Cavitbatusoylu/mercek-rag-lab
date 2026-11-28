import { Fragment, useState } from 'react';
import { describeChunk, formatScore } from '../../../core/pipeline/format';
import { chunkGain } from '../../../core/pipeline/relevance';
import type { QueryTrace, QuestionTrace } from '../../../core/pipeline/trace';
import { Button } from '../../../ui/Button';
import { describeConfig } from '../../describe';
import { formatDecimal, formatDuration, formatInteger } from '../../format';
import { REGISTRIES } from '../../runs';
import { RelevanceBadge, RevealChunkButton, Stat, StageHeader, StatList, TableScroll, TD, TH } from '../parts';

const PAGE_SIZE = 10;

export function RetrievalView({ trace, questionTrace }: { trace: QueryTrace; questionTrace: QuestionTrace | null }) {
  const { indexing } = trace.corpus;
  const { candidates, queryTerms } = trace.retrieval.output;
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [open, setOpen] = useState<string | null>(null);
  const params = describeConfig(REGISTRIES, trace.config).retriever.params;
  const stats = indexing.output.stats;

  return (
    <div className="space-y-6">
      <StageHeader title="Getirim" component={trace.retrieval.component} durationMs={trace.retrieval.durationMs}>
        <p>
          BM25 sorgudaki her terimi parçalarda arar. Bir terimin katkısı, parçada kaç kez geçtiğine (tf), kaç parçada
          geçtiğine (idf: nadir terim daha değerlidir) ve parçanın uzunluğuna bağlıdır. Hiçbir sorgu terimini içermeyen
          parçanın skoru 0’dır ve aday sayılmaz.
        </p>
        <p>Dizin bir kez kurulur ({formatDuration(indexing.durationMs)}); her sorgu yalnızca aramayı çalıştırır.</p>
      </StageHeader>

      <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {params.map((param) => (
          <div key={param.key} className="flex gap-1.5">
            <dt className="text-ink-muted">{param.label}:</dt>
            <dd className="font-medium">{param.value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="query-analysis" className="space-y-2">
        <h3 id="query-analysis" className="text-base font-semibold">
          Sorgu analizi
        </h3>
        <p className="text-sm text-ink-muted">
          Sorgu, parçalarla aynı analizden geçer (sözcüklere ayırma, küçük harfe çevirme, ayarlara göre aksan katlama ve ek
          kırpma). Eşleşme bu terimler üzerinden yapılır:
        </p>
        <p className="text-sm">“{trace.query}”</p>
        {queryTerms && queryTerms.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5" aria-label="Sorgu terimleri">
            {queryTerms.map((term, index) => (
              <li key={`${term}-${index}`} className="rounded-sm bg-sunken px-1.5 py-0.5 font-mono text-sm">
                {term}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-muted">Sorgudan hiç terim çıkmadı.</p>
        )}
      </section>

      {stats && (
        <StatList>
          <Stat label="Dizindeki parça" value={formatInteger(stats.documents)} />
          <Stat label="Farklı terim" value={formatInteger(stats.vocabularySize)} />
          <Stat label="Parça başına ortalama terim" value={formatDecimal(Number(stats.averageTerms.toFixed(1)))} />
          <Stat label="Aday (skor > 0)" value={formatInteger(candidates.length)} />
        </StatList>
      )}

      {candidates.length === 0 ? (
        <p className="rounded-md bg-sunken px-3 py-2 text-sm">Hiçbir parça sorgu terimlerinden birini içermiyor; aday yok.</p>
      ) : (
        <>
          <TableScroll label="Adaylar ve skorları">
            <table className="w-full text-sm">
              <thead className="bg-surface">
                <tr>
                  <th scope="col" className={`${TH} text-right`}>Sıra</th>
                  <th scope="col" className={TH}>Parça</th>
                  <th scope="col" className={`${TH} text-right`}>Skor</th>
                  {questionTrace && <th scope="col" className={TH}>Alaka</th>}
                  <th scope="col" className={TH}>Ayrıntı</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {candidates.slice(0, visible).map((candidate) => {
                  const expanded = open === candidate.chunk.id;
                  const detailsId = `breakdown-${candidate.chunk.id}`;
                  return (
                    <Fragment key={candidate.chunk.id}>
                      <tr className={candidate.rank <= trace.config.k ? '' : 'text-ink-muted'}>
                        <td className={`${TD} text-right tabular-nums`}>{candidate.rank}</td>
                        <td className={TD}>
                          <span className="block">{describeChunk(candidate.chunk)}</span>
                          <span className="flex flex-wrap gap-x-3">
                            <span className="font-mono text-xs text-ink-muted">{candidate.chunk.id}</span>
                            <RevealChunkButton chunk={candidate.chunk} />
                          </span>
                        </td>
                        <td className={`${TD} text-right tabular-nums`}>{formatScore(candidate.score)}</td>
                        {questionTrace && (
                          <td className={TD}>
                            <RelevanceBadge gain={chunkGain(candidate.chunk, questionTrace.question, trace.config.minCoverage)} />
                          </td>
                        )}
                        <td className={TD}>
                          <button
                            type="button"
                            aria-expanded={expanded}
                            aria-controls={detailsId}
                            onClick={() => setOpen(expanded ? null : candidate.chunk.id)}
                            className="rounded-sm text-sm whitespace-nowrap text-accent underline underline-offset-2"
                          >
                            {expanded ? 'Terim katkılarını gizle' : 'Terim katkıları'}
                          </button>
                        </td>
                      </tr>
                      {expanded && (
                        <tr id={detailsId} className="bg-surface">
                          <td colSpan={questionTrace ? 5 : 4} className="px-3 py-3">
                            <TermBreakdown breakdown={candidate.breakdown ?? []} total={candidate.score} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </TableScroll>
          <p className="text-sm text-ink-muted">
            Soluk satırlar ilk k = {trace.config.k} sonucun dışında kalan adaylar.
          </p>
          {candidates.length > visible && (
            <Button size="sm" onClick={() => setVisible((count) => count + PAGE_SIZE * 2)}>
              Daha fazla aday göster ({formatInteger(candidates.length - visible)} kaldı)
            </Button>
          )}
        </>
      )}
    </div>
  );
}

function TermBreakdown({ breakdown, total }: { breakdown: readonly { term: string; tf: number; idf: number; contribution: number }[]; total: number }) {
  if (breakdown.length === 0) return <p className="text-sm text-ink-muted">Bu parça için terim dökümü yok.</p>;
  return (
    <table className="text-sm">
      <caption className="pb-2 text-left text-xs text-ink-muted">
        Skor, eşleşen terimlerin katkılarının toplamıdır: {formatScore(total)}
      </caption>
      <thead>
        <tr>
          <th scope="col" className="pr-4 text-left text-xs font-semibold text-ink-muted">Terim</th>
          <th scope="col" className="pr-4 text-right text-xs font-semibold text-ink-muted">tf</th>
          <th scope="col" className="pr-4 text-right text-xs font-semibold text-ink-muted">idf</th>
          <th scope="col" className="text-right text-xs font-semibold text-ink-muted">Katkı</th>
        </tr>
      </thead>
      <tbody>
        {breakdown.map((row) => (
          <tr key={row.term}>
            <td className="pr-4 font-mono">{row.term}</td>
            <td className="pr-4 text-right tabular-nums">{formatInteger(row.tf)}</td>
            <td className="pr-4 text-right tabular-nums">{formatScore(row.idf)}</td>
            <td className="text-right tabular-nums">{formatScore(row.contribution)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
