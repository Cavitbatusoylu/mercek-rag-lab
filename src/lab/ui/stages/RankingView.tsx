import { m } from 'motion/react';
import { describeChunk, formatScore, formatScorePair } from '../../../core/pipeline/format';
import { EASE } from '../../../ui/motion/tokens';
import { chunkGain } from '../../../core/pipeline/relevance';
import type { QueryTrace, QuestionTrace } from '../../../core/pipeline/trace';
import { formatDecimal, formatDuration } from '../../format';
import { RelevanceBadge, RevealChunkButton, StageHeader, TableScroll, TD, TH } from '../parts';

/** How many candidates the score chart shows beyond k, so the cut-off is visible. */
const CHART_EXTRA = 5;

export function RankingView({ trace, questionTrace }: { trace: QueryTrace; questionTrace: QuestionTrace | null }) {
  const { k, minScore, minCoverage } = trace.config;
  const { presented, abstained, topScore } = trace.ranking.output;
  const candidates = trace.reranking.output.candidates;
  const reranked = trace.config.reranker.id !== 'none';
  const shown = candidates.slice(0, k + CHART_EXTRA);
  const scale = Math.max(topScore ?? 0, minScore, 1e-9);
  const gainOf = (chunk: (typeof candidates)[number]['chunk']) =>
    questionTrace ? chunkGain(chunk, questionTrace.question, minCoverage) : null;

  const [topText, thresholdText] = formatScorePair(topScore ?? 0, minScore);
  const decision =
    topScore === null
      ? 'Hiç aday olmadığı için sistem “yeterli bilgi yok” dedi.'
      : abstained
        ? `En iyi skor (${topText}) “yeterli bilgi yok” eşiğinin (${thresholdText}) altında. Sistem hiç parça sunmadı.`
        : `En iyi skor (${topText}) eşiğe (${thresholdText}) ulaştı. İlk ${presented.length} aday sunuldu.`;

  return (
    <div className="space-y-6">
      <StageHeader title="Sıralama" stage="ranking" component={null} durationMs={trace.ranking.durationMs}>
        <p>
          Adaylar skora göre sıralanır; eşit skorlu adaylar kaynaktaki sıralarıyla dizilir. Sistem ya ilk k adayı sunar ya
          da en iyi skor eşiğin altındaysa hiçbir şey sunmaz. Bu eşik basit bir kuraldır: cevabı kaynaklarda olmayan bir
          soru da yüksek skor alabilir.
        </p>
      </StageHeader>

      {reranked && (
        <section aria-labelledby="rerank-title" className="space-y-3">
          <h3 id="rerank-title" className="flex flex-wrap items-center gap-2 text-base font-semibold">
            Yeniden sıralama: {trace.reranking.component?.label}
          </h3>
          <p className="text-sm text-ink-muted">
            Getiricinin skoru bir çarpanla güncellendi; sıralama aşaması bu yeni skorlara bakar. Ölçülen süre:{' '}
            {formatDuration(trace.reranking.durationMs)}. İlk {Math.min(candidates.length, k + CHART_EXTRA)} aday gösteriliyor.
          </p>
          <TableScroll label="Yeniden sıralama">
            <table className="w-full text-sm">
              <thead className="bg-surface">
                <tr>
                  <th scope="col" className={`${TH} text-right`}>Yeni sıra</th>
                  <th scope="col" className={`${TH} text-right`}>Önceki sıra</th>
                  <th scope="col" className={TH}>Parça</th>
                  <th scope="col" className={`${TH} text-right`}>Çarpan</th>
                  <th scope="col" className={TH}>Neden</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shown.map((candidate) => {
                  const before = candidate.rerank?.retrievalRank ?? candidate.rank;
                  const moved = before - candidate.rank;
                  return (
                    <tr key={candidate.chunk.id}>
                      <td className={`${TD} text-right tabular-nums`}>{candidate.rank}</td>
                      <td className={`${TD} text-right tabular-nums`}>
                        {before}
                        {moved !== 0 && (
                          <span className={'ml-1 text-xs ' + (moved > 0 ? 'text-success' : 'text-ink-muted')}>
                            {moved > 0 ? `↑${moved}` : `↓${-moved}`}
                          </span>
                        )}
                      </td>
                      <td className={TD}>{describeChunk(candidate.chunk)}</td>
                      <td className={`${TD} text-right tabular-nums`}>× {formatDecimal(Number((candidate.rerank?.factor ?? 1).toFixed(2)))}</td>
                      <td className={`${TD} text-xs text-ink-muted`}>{candidate.rerank?.note ?? ''}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableScroll>
        </section>
      )}

      <p className={'rounded-md px-3 py-2 text-sm ' + (abstained ? 'bg-warning-soft text-warning' : 'bg-sunken')}>
        {decision}
      </p>

      {shown.length > 0 && (
        <figure className="space-y-3">
          <figcaption className="text-sm text-ink-muted">
            İlk {shown.length} adayın skoru. Dikey çizgi eşik ({formatScore(minScore)}); koyu çubuklar sunulan sonuçlar.
          </figcaption>
          <ol className="relative space-y-1.5">
            {shown.map((candidate) => {
              const isShown = !abstained && candidate.rank <= k;
              const gain = gainOf(candidate.chunk);
              const width = `${(candidate.score / scale) * 100}%`;
              return (
                <li key={candidate.chunk.id} className="grid grid-cols-[2rem_1fr_3.5rem] items-center gap-2 text-sm sm:grid-cols-[2rem_1fr_3.5rem_5rem]">
                  <span className="text-right text-ink-muted tabular-nums">{candidate.rank}.</span>
                  <span className="relative h-5 rounded-xs bg-sunken" aria-hidden="true">
                    <m.span
                      key={trace.query}
                      className={'absolute inset-y-0 left-0 origin-left rounded-xs ' + (isShown ? 'bg-accent' : 'bg-line-strong opacity-60')}
                      style={{ width }}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.6, ease: [...EASE.standard], delay: candidate.rank * 0.04 }}
                    />
                    <span className="absolute inset-y-[-3px] w-0.5 bg-ink" style={{ left: `${(minScore / scale) * 100}%` }} />
                  </span>
                  <span className="text-right tabular-nums">{formatScore(candidate.score)}</span>
                  <span className="sr-only">
                    {describeChunk(candidate.chunk)}, {isShown ? 'sunuldu' : 'sunulmadı'}
                    {gain === null ? '' : gain > 0 ? ', ilgili' : ', ilgisiz'}
                  </span>
                  <span aria-hidden="true" className="hidden text-xs text-ink-muted sm:block">
                    {gain === null ? '' : gain > 0 ? 'ilgili' : ''}
                  </span>
                  {candidate.rank === k && candidates.length > k && (
                    <span aria-hidden="true" className="col-span-full border-t border-dashed border-line-strong pt-0.5 text-xs text-ink-muted">
                      k = {k} sınırı
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </figure>
      )}

      <section aria-labelledby="presented-title" className="space-y-3">
        <h3 id="presented-title" className="text-base font-semibold">
          Sunulan sonuçlar
        </h3>
        {presented.length === 0 ? (
          <p className="text-sm text-ink-muted">Sistem “yeterli bilgi yok” dediği için sunulan sonuç yok.</p>
        ) : (
          <ol className="space-y-3">
            {presented.map((candidate) => {
              const gain = gainOf(candidate.chunk);
              return (
                <li key={candidate.chunk.id} className="space-y-2 rounded-md border border-line bg-raised p-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
                      <span className="font-semibold tabular-nums">{candidate.rank}.</span>
                      <span>{describeChunk(candidate.chunk)}</span>
                      <span className="text-ink-muted tabular-nums">skor {formatScore(candidate.score)}</span>
                      {gain !== null && <RelevanceBadge gain={gain} />}
                    </span>
                    <RevealChunkButton chunk={candidate.chunk} />
                  </div>
                  <p className="line-clamp-5 text-sm whitespace-pre-wrap">{candidate.chunk.text}</p>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
