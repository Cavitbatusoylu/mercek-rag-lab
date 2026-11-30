import { m } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { describeChunk, formatScore, formatScorePair } from '../../core/pipeline/format';
import type { QueryTrace } from '../../core/pipeline/trace';
import { downloadText } from '../../lab/download';
import { formatInteger } from '../../lab/format';
import { REGISTRIES } from '../../lab/runs';
import { RevealChunkButton, useRevealRange } from '../../lab/ui/parts';
import { Button } from '../../ui/Button';
import { ImplementationBadge } from '../../ui/ImplementationBadge';
import type { WorkspaceDocument } from '../documents';
import { analyzerOptions, buildExport, buildWorkspacePrompt, exportMarkdown } from '../run';
import { configKey } from '../../lab/configCodec';
import { EASE } from '../../ui/motion/tokens';
import { Burst, GrowBar, SPRING } from './motion';
import { ColumnHeading, HighlightTerms, Section } from './parts';

interface OutputPanelProps {
  documents: readonly WorkspaceDocument[];
  trace: QueryTrace | null;
  /** Lowers the “yeterli bilgi yok” threshold (the settings live in the store). */
  onSetThreshold: (minScore: number) => void;
  /** Changes on every run; replays the result animation. */
  runId: number;
}

export function OutputPanel({ documents, trace, onSetThreshold, runId }: OutputPanelProps) {
  return (
    <div className="space-y-7 p-4 md:p-5">
      <ColumnHeading step={3} title="Çıktılar" lead="Kaynak numaralı cevap, sistemin sunduğu parçalar, dil modeline gidecek istem ve dışa aktarma." />
      {documents.length === 0 ? (
        <p className="text-sm text-ink-muted">Belge eklediğinde ve bir soru çalıştırdığında sonuçlar burada görünür.</p>
      ) : !trace ? (
        <p className="text-sm text-ink-muted">Belgeler hazır. Soldaki kutuya bir soru yazıp “Çalıştır”a bas.</p>
      ) : (
        <Results documents={documents} trace={trace} onSetThreshold={onSetThreshold} runId={runId} />
      )}
    </div>
  );
}

function Results({ documents, trace, onSetThreshold, runId }: Required<OutputPanelProps> & { trace: QueryTrace }) {
  const { presented, abstained, topScore } = trace.ranking.output;
  const { minScore } = trace.config;
  const terms = useMemo(() => new Set(trace.retrieval.output.queryTerms ?? []), [trace]);
  const options = analyzerOptions(trace.config);
  const prompt = presented.length > 0 ? buildWorkspacePrompt(trace.query, presented) : null;
  const [topText, thresholdText] = formatScorePair(topScore ?? 0, minScore);
  const answer = trace.generation.output;
  const reveal = useRevealRange();
  // A threshold just below the best score, on the retriever's own step (0.1 for BM25, 0.01 for cosine scores).
  const step = REGISTRIES.retrievers.get(trace.config.retriever.id)?.scoreScale?.step ?? 0.1;
  const lowered = topScore === null ? 0 : Number((Math.floor(topScore / step) * step).toFixed(2));
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  // A new run or new settings (a new result) replays the entrance animations.
  const replay = `${runId}|${trace.query}|${configKey(trace.config)}`;
  const best = presented[0]?.score ?? 1;

  return (
    <>
      <Section title="Karar">
        <p className="text-sm">“{trace.query}”</p>
        <div className="relative">
          <m.p
            key={replay}
            role="status"
            initial={{ opacity: 0, scale: 0.94, y: 6 }}
            animate={abstained ? { opacity: 1, scale: 1, y: 0, x: [0, -7, 7, -4, 4, 0] } : { opacity: 1, scale: 1, y: 0 }}
            transition={abstained ? { duration: 0.55, ease: [...EASE.standard] } : SPRING}
            className={
              'flex items-start gap-2.5 rounded-md px-3 py-2.5 text-sm ' +
              (abstained ? 'bg-warning-soft text-warning' : 'bg-success-soft text-success')
            }
          >
            <m.span
              aria-hidden="true"
              className="grid size-5 shrink-0 place-items-center rounded-full bg-current/15 text-xs font-bold"
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ ...SPRING, delay: 0.12 }}
            >
              {abstained ? '!' : '✓'}
            </m.span>
            <span>
              {topScore === null
                ? 'Hiçbir parça sorudaki terimleri içermiyor. Sistem “yeterli bilgi yok” dedi.'
                : abstained
                  ? `En iyi skor (${topText}) eşiğin (${thresholdText}) altında. Sistem “yeterli bilgi yok” dedi.`
                  : `${formatInteger(presented.length)} parça sunuldu. En iyi skor ${topText}, eşik ${thresholdText}.`}
            </span>
          </m.p>
          {!abstained && <Burst id={runId} key={`burst|${replay}`} />}
        </div>
        {abstained && topScore !== null && (
          <div className="space-y-2">
            <p className="text-xs text-ink-muted">
              Eşik sabit bir skordur; küçük belge setlerinde skorlar da küçük olur. Eşiği düşürebilir ya da soruyu belgelerdeki
              sözcüklerle yeniden yazabilirsin.
            </p>
            <Button size="sm" onClick={() => onSetThreshold(lowered)}>
              Eşiği {formatScore(lowered)} yap ve yeniden dene
            </Button>
          </div>
        )}
      </Section>

      <Section title="Cevap" action={trace.generation.component && <ImplementationBadge kind={trace.generation.component.implementation} />}>
        <m.div
          key={`answer|${replay}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING, delay: 0.1 }}
          className={'space-y-2 rounded-md border p-3 ' + (answer.abstained ? 'border-warning bg-warning-soft' : 'border-line bg-raised shadow-card')}
        >
          {answer.abstained ? (
            <p className="text-sm">
              <strong>Yeterli bilgi yok.</strong>{' '}
              {answer.reason === 'no-context'
                ? 'Sunulan parça olmadığı için cevap kurulmadı.'
                : 'Sunulan parçaların hiçbir cümlesi soruyu yeterince desteklemedi.'}
            </p>
          ) : (
            <>
              <p className="text-sm leading-relaxed">{answer.text}</p>
              <ul className="space-y-1 text-xs text-ink-muted">
                {answer.sentences.map((sentence) => (
                  <li key={`${sentence.chunkId}-${sentence.range.start}`} className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-semibold text-ink tabular-nums">[{sentence.citation}]</span>
                    <span>{sentence.sourceTitle}</span>
                    <button
                      type="button"
                      onClick={() => reveal(sentence.sourceId, sentence.range, `Cevaptaki [${sentence.citation}] cümlesi`)}
                      className="rounded-sm text-accent underline underline-offset-2"
                    >
                      Kaynakta göster
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </m.div>
        <p className="text-xs text-ink-muted">
          Cevap yalnızca sunulan parçalardaki cümlelerden kurulur; [n], n. sıradaki sunulan parçayı gösterir.
        </p>
      </Section>

      {presented.length > 0 && (
        <Section title={`Sunulan parçalar (${presented.length})`}>
          <p className="text-xs text-ink-muted">Vurgulu sözcükler, sorgu terimlerinin bu parçada geçtiği yerlerdir.</p>
          <ol className="space-y-3">
            {presented.map((candidate, index) => (
              <m.li
                key={`${replay}|${candidate.chunk.id}`}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...SPRING, delay: 0.15 + index * 0.07 }}
                className="mk-lift space-y-2 rounded-md border border-line bg-raised p-3 hover:shadow-card"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="text-sm font-semibold tabular-nums">
                    {candidate.rank}. <span className="font-normal text-ink-muted">skor {formatScore(candidate.score)}</span>
                  </span>
                  <RevealChunkButton chunk={candidate.chunk} />
                </div>
                <GrowBar value={candidate.score / best} delay={0.25 + index * 0.07} className={index === 0 ? 'bg-accent' : 'bg-iris'} />
                <p className="text-xs text-ink-muted">{describeChunk(candidate.chunk)}</p>
                <p className="relative max-h-48 overflow-y-auto text-sm whitespace-pre-wrap">
                  <HighlightTerms text={candidate.chunk.text} terms={terms} options={options} />
                </p>
                {candidate.breakdown && candidate.breakdown.length > 0 && (
                  <p className="text-xs text-ink-muted">
                    Katkılar:{' '}
                    {candidate.breakdown.map((part) => `${part.term} ${formatScore(part.contribution)}`).join(' · ')}
                  </p>
                )}
                {candidate.fusion && (
                  <p className="text-xs text-ink-muted">
                    Birleştirme:{' '}
                    {candidate.fusion
                      .map((part) => `${part.retriever} ${part.rank === null ? 'listede yok' : `${part.rank}. sıra`}`)
                      .join(' · ')}
                  </p>
                )}
                {candidate.rerank && candidate.rerank.factor !== 1 && (
                  <p className="text-xs text-ink-muted">
                    Yeniden sıralama: getirimde {candidate.rerank.retrievalRank}. sıradaydı, skor × {formatScore(candidate.rerank.factor)}.
                  </p>
                )}
              </m.li>
            ))}
          </ol>
        </Section>
      )}

      <Section title="İstem önizlemesi" action={<ImplementationBadge kind="simulation" />}>
        {prompt ? (
          <>
            <p className="text-xs text-ink-muted">
              Bir dil modeline gidecek istem. Gerçekten sunulan parçalardan kurulur; Mercek bunu hiçbir yere göndermez.
            </p>
            <pre tabIndex={0} aria-label="Dil modeline gidecek istem" className="relative max-h-72 overflow-auto rounded-md bg-sunken p-3 font-mono text-xs whitespace-pre-wrap">
              {prompt}
            </pre>
            <CopyTextButton text={prompt} />
          </>
        ) : (
          <p className="text-sm text-ink-muted">Sunulan parça olmadığı için istem kurulmadı. Bir dil modeli bu durumda bağlamsız kalırdı.</p>
        )}
      </Section>

      <Section title="Dışa aktar">
        <p className="text-xs text-ink-muted">Dosyalar bu tarayıcıda oluşturulup doğrudan indirilir.</p>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            onClick={() =>
              downloadText(`mercek-proje-${stamp}.json`, 'application/json', JSON.stringify(buildExport(documents, trace), null, 2))
            }
          >
            JSON indir
          </Button>
          <Button
            size="sm"
            onClick={() => downloadText(`mercek-proje-${stamp}.md`, 'text/markdown', exportMarkdown(REGISTRIES, buildExport(documents, trace)))}
          >
            Markdown indir
          </Button>
        </div>
      </Section>

      <Section title="Neden metrik yok?">
        <p className="text-xs text-ink-muted">
          Recall, MRR ve nDCG, doğru cevabın belgelerde nerede olduğu bilindiğinde hesaplanabilir. Kendi belgelerinde bu bilgi
          yok, bu yüzden uydurma bir puan gösterilmez. Metrikleri ve hata teşhisini görmek için örnek veriyle çalışan{' '}
          <a href="#/lab/pipeline" className="text-accent underline underline-offset-2">
            boru hattı
          </a>{' '}
          sayfasını kullan.
        </p>
      </Section>
    </>
  );
}

function CopyTextButton({ text }: { text: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  useEffect(() => {
    if (status === 'idle') return;
    const timer = window.setTimeout(() => setStatus('idle'), 3000);
    return () => window.clearTimeout(timer);
  }, [status]);
  return (
    <div className="flex items-center gap-3">
      <Button
        size="sm"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setStatus('copied');
          } catch {
            setStatus('failed');
          }
        }}
      >
        İstemi kopyala
      </Button>
      <span role="status" className="text-xs text-ink-muted">
        {status === 'copied' && 'Panoya kopyalandı.'}
        {status === 'failed' && 'Tarayıcı panoya yazmaya izin vermedi; metni seçip kopyalayabilirsin.'}
      </span>
    </div>
  );
}
