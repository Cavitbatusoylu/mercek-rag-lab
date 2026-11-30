import { useEffect, useState } from 'react';
import type { PipelineConfig } from '../../core/pipeline/config';
import { describeChunk, formatScore, formatScorePair } from '../../core/pipeline/format';
import { PageHeader, PageSection } from '../../pages/PageParts';
import { Button } from '../../ui/Button';
import { ImplementationBadge } from '../../ui/ImplementationBadge';
import type { ComparedResult, MetricDifference, Side, SideResult } from '../compare';
import { ANSWER_COPY, DIAGNOSIS_COPY } from '../copy';
import { describeConfig, summarizeConfig } from '../describe';
import { downloadText } from '../download';
import { buildComparisonExport, comparisonToJson, comparisonToMarkdown } from '../exportComparison';
import { Flash } from '../../ui/motion/kit';
import { formatDelta, formatInteger, formatMetric } from '../format';
import { REGISTRIES } from '../runs';
import { clearSourceMark } from '../sourceMark';
import { ConfigForm } from './ConfigForm';
import { CopyLinkButton } from './CopyLinkButton';
import { DiagnosisBadge, RelevanceBadge, RevealChunkButton, TableScroll, TD, TH, ToneBadge } from './parts';
import { QuestionPicker } from './QuestionPicker';
import { SourceViewer } from './SourceViewer';
import { COMPARE_DEFAULTS, useCompareLab } from './useCompareLab';

const SIDE_NAME: Record<Side, string> = { a: 'A', b: 'B' };
const other = (side: Side): Side => (side === 'a' ? 'b' : 'a');

/** Which side a metric difference favours, in words (never colour alone). */
function verdict(metric: MetricDifference): string {
  if (metric.delta === null) return metric.a === null && metric.b === null ? 'iki tarafta da tanımsız' : 'karşılaştırılamaz';
  const rounded = Number(metric.delta.toFixed(3));
  if (rounded === 0) return 'aynı';
  return rounded > 0 ? 'B daha yüksek' : 'A daha yüksek';
}

function ConfigCard({
  side,
  config,
  onChange,
  copyFrom,
}: {
  side: Side;
  config: PipelineConfig;
  onChange: (config: PipelineConfig) => void;
  copyFrom: PipelineConfig;
}) {
  const [editing, setEditing] = useState(false);
  const description = describeConfig(REGISTRIES, config);
  const formId = `compare-form-${side}`;
  const same = JSON.stringify(config) === JSON.stringify(copyFrom);
  return (
    <section aria-labelledby={`compare-config-${side}`} className="space-y-4 rounded-lg border border-line bg-surface p-4">
      <div className="flex items-baseline gap-3">
        <h3 id={`compare-config-${side}`} className="text-lg font-semibold">
          {SIDE_NAME[side]}
        </h3>
        <p className="min-w-0 text-sm text-ink-muted">{summarizeConfig(REGISTRIES, config)}</p>
      </div>
      <dl className="space-y-2 text-sm">
        {[description.chunker, description.retriever].map((choice) => (
          <div key={choice.id} className="space-y-1">
            <dt className="flex flex-wrap items-center gap-2 font-medium">
              {choice.label}
              <ImplementationBadge kind={choice.implementation} />
            </dt>
            <dd className="text-ink-muted">{choice.params.map((p) => `${p.label}: ${p.value}`).join('; ')}</dd>
          </div>
        ))}
        <div>
          <dt className="sr-only">Sunum ve değerlendirme</dt>
          <dd className="text-ink-muted">{description.settings.map((p) => `${p.label}: ${p.value}`).join('; ')}</dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" aria-expanded={editing} aria-controls={formId} onClick={() => setEditing((value) => !value)}>
          {editing ? 'Ayarları kapat' : 'Ayarları değiştir'}
        </Button>
        <Button size="sm" variant="ghost" disabled={same} onClick={() => onChange(copyFrom)}>
          {SIDE_NAME[other(side)]} ile aynı yap
        </Button>
      </div>
      {editing && (
        <div id={formId} className="border-t border-line pt-4">
          <ConfigForm idPrefix={`compare-${side}`} config={config} defaults={COMPARE_DEFAULTS[side]} onChange={onChange} />
        </div>
      )}
    </section>
  );
}

function crossRank(result: ComparedResult, side: Side): string | null {
  if (result.otherRank === undefined) return null;
  const name = SIDE_NAME[other(side)];
  if (result.otherRank === null) return `${name} tarafında aday değil`;
  if (result.otherPresented) return result.otherRank === result.rank ? `${name} tarafında da ${result.rank}.` : `${name} tarafında ${result.otherRank}.`;
  return `${name} tarafında ${result.otherRank}. (sunulmadı)`;
}

function ResultColumn({ side, result, sameChunking }: { side: Side; result: SideResult; sameChunking: boolean }) {
  const { abstained, topScore } = result.trace.ranking.output;
  return (
    <section aria-labelledby={`compare-results-${side}`} className="min-w-0 space-y-3">
      <h3 id={`compare-results-${side}`} className="text-base font-semibold">
        {SIDE_NAME[side]} tarafının sunduğu sonuçlar
      </h3>
      {abstained ? (
        <p className="rounded-md bg-warning-soft px-3 py-2 text-sm text-warning">
          “Yeterli bilgi yok” dedi (
          {topScore === null
            ? 'hiç aday yok'
            : (([score, threshold]) => `en iyi skor ${score}, eşik ${threshold}`)(formatScorePair(topScore, result.config.minScore))}
          ).
        </p>
      ) : (
        <ol className="space-y-2">
          {result.results.map((item) => {
            const cross = crossRank(item, side);
            const moved = sameChunking && (item.otherRank !== item.rank || item.otherPresented === false);
            return (
              <li
                key={item.chunk.id}
                className={
                  'space-y-1.5 rounded-md border bg-raised p-3 text-sm ' +
                  (moved ? 'border-line border-l-4 border-l-accent' : 'border-line')
                }
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold tabular-nums">{item.rank}.</span>
                  <span className="min-w-0">{describeChunk(item.chunk)}</span>
                  <RelevanceBadge gain={item.gain} />
                  {moved && <span className="rounded-sm bg-accent-soft px-1.5 py-px text-xs font-medium text-ink">Sırası değişti</span>}
                </div>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs text-ink-muted">
                  <span className="tabular-nums">skor {formatScore(item.score)}</span>
                  {cross && <span className={moved ? 'font-medium text-ink' : ''}>{cross}</span>}
                  <RevealChunkButton chunk={item.chunk} />
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <AnswerBox result={result} side={side} />
    </section>
  );
}

function AnswerBox({ result, side }: { result: SideResult; side: Side }) {
  const answer = result.trace.generation.output;
  const verdict = ANSWER_COPY[result.trace.evaluation.output.answer.verdict];
  return (
    <div className="space-y-2 rounded-md border border-dashed border-line-strong p-3 text-sm">
      <p className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{SIDE_NAME[side]} tarafının cevabı</span>
        <ToneBadge tone={verdict.tone}>{verdict.label}</ToneBadge>
      </p>
      <p className={answer.abstained ? 'text-warning' : ''}>{answer.abstained ? 'Yeterli bilgi yok.' : answer.text}</p>
    </div>
  );
}

export function ComparePage() {
  const { state, update, comparison, report } = useCompareLab();
  const [exportStatus, setExportStatus] = useState('');
  useEffect(() => clearSourceMark(), [state.questionId]);

  const exportAs = (kind: 'json' | 'markdown') => {
    const data = buildComparisonExport(REGISTRIES, comparison, report, window.location.href, new Date());
    const base = `mercek-karsilastirma-${state.questionId}`;
    if (kind === 'json') downloadText(`${base}.json`, 'application/json', comparisonToJson(data));
    else downloadText(`${base}.md`, 'text/markdown', comparisonToMarkdown(data));
    setExportStatus(`${base}.${kind === 'json' ? 'json' : 'md'} indirildi. Dosya bu tarayıcıda oluşturuldu; hiçbir yere gönderilmedi.`);
  };

  return (
    <article className="space-y-10">
      <PageHeader
        title="Yan yana deney"
        lead="Aynı soruyu iki farklı ayarla çalıştır ve neyin değiştiğini gör: sıralama, cevap, metrikler ve teşhis. Sonuçların tamamı bu tarayıcıda hesaplanır."
      />

      <div className="max-w-3xl">
        <QuestionPicker
          idPrefix="compare"
          allowFreeText={false}
          value={{ kind: 'question', questionId: state.questionId }}
          onChange={(query) => query.kind === 'question' && update({ questionId: query.questionId })}
        />
      </div>

      <PageSection id="compare-configs" title="Yapılandırmalar">
        <div className="grid gap-4 lg:grid-cols-2">
          <ConfigCard side="a" config={state.a} copyFrom={state.b} onChange={(a) => update({ a })} />
          <ConfigCard side="b" config={state.b} copyFrom={state.a} onChange={(b) => update({ b })} />
        </div>
      </PageSection>

      <PageSection id="compare-question" title="Bu sorunun sonuçları">
        <TableScroll label="Metrik farkları">
          <table className="w-full text-sm">
            <thead className="bg-surface">
              <tr>
                <th scope="col" className={TH}>Metrik</th>
                <th scope="col" className={`${TH} text-right`}>A</th>
                <th scope="col" className={`${TH} text-right`}>B</th>
                <th scope="col" className={`${TH} text-right`}>Fark (B − A)</th>
                <th scope="col" className={TH}>Okuma</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {comparison.metrics.map((metric) => {
                const changed = metric.delta !== null && Number(metric.delta.toFixed(3)) !== 0;
                return (
                  <tr key={metric.evaluator.id} className={changed ? 'bg-accent-soft' : ''}>
                    <th scope="row" className={`${TD} text-left font-medium`}>{metric.evaluator.label}</th>
                    <td className={`${TD} text-right tabular-nums`}><Flash value={formatMetric(metric.a)} /></td>
                    <td className={`${TD} text-right tabular-nums`}><Flash value={formatMetric(metric.b)} /></td>
                    <td className={`${TD} text-right tabular-nums ${changed ? 'font-semibold' : ''}`}><Flash value={formatDelta(metric.delta)} /></td>
                    <td className={TD}>{verdict(metric)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableScroll>

        <TableScroll label="Teşhis farkları">
          <table className="w-full text-sm">
            <thead className="bg-surface">
              <tr>
                <th scope="col" className={TH}>Kanıt</th>
                <th scope="col" className={TH}>A</th>
                <th scope="col" className={TH}>B</th>
                <th scope="col" className={TH}>Değişim</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {comparison.diagnoses.map((row) => (
                <tr key={String(row.evidenceIndex)} className={row.changed ? 'bg-accent-soft' : ''}>
                  <th scope="row" className={`${TD} text-left font-medium`}>
                    {row.evidenceIndex === null ? 'Soru' : `${row.evidenceIndex + 1}. kanıt`}
                  </th>
                  <td className={TD}>{row.a ? <DiagnosisBadge code={row.a} /> : '—'}</td>
                  <td className={TD}>{row.b ? <DiagnosisBadge code={row.b} /> : '—'}</td>
                  <td className={TD}>{row.changed ? 'değişti' : 'aynı'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>

        <p className="text-sm text-ink-muted">
          {comparison.sameChunking
            ? 'İki taraf kaynakları aynı biçimde parçalıyor, bu yüzden her parçanın diğer taraftaki sırası gösteriliyor. Sırası değişen ya da diğer tarafta sunulmayan sonuçlar “Sırası değişti” etiketi ve sol kenar çizgisiyle işaretli.'
            : 'İki taraf kaynakları farklı parçalıyor. Aynı kimlikli parçalar farklı metinler olduğu için sıralar parça parça karşılaştırılamaz; sonuçları alakalarına (kanıtı kapsayıp kapsamadıklarına) göre karşılaştır.'}
        </p>
        <div className="grid gap-6 lg:grid-cols-2">
          <ResultColumn side="a" result={comparison.a} sameChunking={comparison.sameChunking} />
          <ResultColumn side="b" result={comparison.b} sameChunking={comparison.sameChunking} />
        </div>
      </PageSection>

      <PageSection id="compare-set" title={`Tüm değerlendirme seti (${report.questionCount} soru)`}>
        <p className="text-ink-muted">
          Aynı iki yapılandırma, setteki her soru üzerinde. Metrik ortalamaları yalnızca metriğin tanımlı olduğu sorular
          üzerinden alınır (cevabı kaynaklarda olan {formatInteger(report.metrics[0]?.definedForA ?? 0)} soru).
        </p>
        <TableScroll label="Ortalama metrik farkları">
          <table className="w-full text-sm">
            <thead className="bg-surface">
              <tr>
                <th scope="col" className={TH}>Metrik (ortalama)</th>
                <th scope="col" className={`${TH} text-right`}>A</th>
                <th scope="col" className={`${TH} text-right`}>B</th>
                <th scope="col" className={`${TH} text-right`}>Fark (B − A)</th>
                <th scope="col" className={TH}>Okuma</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {report.metrics.map((metric) => (
                <tr key={metric.evaluator.id}>
                  <th scope="row" className={`${TD} text-left font-medium`}>{metric.evaluator.label}</th>
                  <td className={`${TD} text-right tabular-nums`}><Flash value={formatMetric(metric.a)} /></td>
                  <td className={`${TD} text-right tabular-nums`}><Flash value={formatMetric(metric.b)} /></td>
                  <td className={`${TD} text-right tabular-nums`}><Flash value={formatDelta(metric.delta)} /></td>
                  <td className={TD}>{verdict(metric)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
        <TableScroll label="Teşhis sayıları">
          <table className="w-full text-sm">
            <thead className="bg-surface">
              <tr>
                <th scope="col" className={TH}>Teşhis</th>
                <th scope="col" className={`${TH} text-right`}>A</th>
                <th scope="col" className={`${TH} text-right`}>B</th>
                <th scope="col" className={`${TH} text-right`}>Fark (B − A)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {report.diagnosisCounts.map((row) => (
                <tr key={row.code} className={row.a !== row.b ? 'bg-accent-soft' : ''}>
                  <th scope="row" className={`${TD} text-left font-normal`}>
                    <DiagnosisBadge code={row.code} />
                  </th>
                  <td className={`${TD} text-right tabular-nums`}>{row.a}</td>
                  <td className={`${TD} text-right tabular-nums`}>{row.b}</td>
                  <td className={`${TD} text-right tabular-nums ${row.a !== row.b ? 'font-semibold' : ''}`}>
                    {row.b === row.a ? '0' : `${row.b > row.a ? '+' : '−'}${Math.abs(row.b - row.a)}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
        {report.changedQuestions.length === 0 ? (
          <p className="text-sm text-ink-muted">Hiçbir sorunun teşhisi değişmedi.</p>
        ) : (
          <div className="space-y-2">
            <h3 className="text-base font-semibold">Teşhisi değişen sorular ({report.changedQuestions.length})</h3>
            <ul className="divide-y divide-line rounded-md border border-line">
              {report.changedQuestions.map(({ question, a, b }) => (
                <li key={question.id}>
                  <button
                    type="button"
                    aria-current={question.id === state.questionId ? 'true' : undefined}
                    onClick={() => update({ questionId: question.id })}
                    className={'block w-full space-y-1 px-3 py-2 text-left text-sm hover:bg-sunken ' + (question.id === state.questionId ? 'bg-accent-soft' : '')}
                  >
                    <span className="block">
                      <span className="font-mono text-xs text-ink-muted">{question.id}</span> {question.question}
                    </span>
                    <span className="block text-xs text-ink-muted">
                      A: {a.map((code) => DIAGNOSIS_COPY[code].label).join(', ')}. B: {b.map((code) => DIAGNOSIS_COPY[code].label).join(', ')}.
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </PageSection>

      <PageSection id="compare-export" title="Dışa aktar ve paylaş">
        <p className="text-ink-muted">
          JSON, iki yapılandırmayı ve ham sayıları içerir; deneyi tekrarlamak için yeterlidir. Markdown aynı içeriği okunur
          tablolar olarak verir. Bağlantı, sayfanın bu hâlini açar.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="primary" onClick={() => exportAs('json')}>
            JSON indir
          </Button>
          <Button size="sm" onClick={() => exportAs('markdown')}>
            Markdown indir
          </Button>
        </div>
        <p role="status" className="text-xs text-ink-muted">
          {exportStatus}
        </p>
        <CopyLinkButton />
      </PageSection>

      <SourceViewer />
    </article>
  );
}
