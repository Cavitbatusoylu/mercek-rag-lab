import { describeChunk, formatPercentPair } from '../../../core/pipeline/format';
import type { QueryTrace, QuestionTrace } from '../../../core/pipeline/trace';
import { getSource } from '../../../data/sources';
import { Button } from '../../../ui/Button';
import { ImplementationBadge } from '../../../ui/ImplementationBadge';
import { STAGE_LABEL } from '../../copy';
import { Flash } from '../../../ui/motion/kit';
import { formatInteger, formatMetric } from '../../format';
import { REGISTRIES } from '../../runs';
import { DiagnosisBadge, RevealEvidenceButton, StageHeader } from '../parts';

interface EvaluationViewProps {
  trace: QueryTrace;
  questionTrace: QuestionTrace | null;
  onPickQuestion: () => void;
}

export function EvaluationView({ trace, questionTrace, onPickQuestion }: EvaluationViewProps) {
  if (!questionTrace) {
    return (
      <div className="space-y-6">
        <StageHeader title="Değerlendirme" stage="evaluation" component={null} durationMs={null} />
        <div className="space-y-3 rounded-md bg-sunken px-4 py-3 text-sm">
          <p>
            “{trace.query}” için doğru kanıt bilinmiyor, bu yüzden metrik ve teşhis hesaplanamaz. Uydurma bir puan
            gösterilmez.
          </p>
          <Button size="sm" onClick={onPickQuestion}>
            Değerlendirme setinden bir soru seç
          </Button>
        </div>
      </div>
    );
  }

  const { question, config } = questionTrace;
  const { metrics, diagnoses } = questionTrace.evaluation.output;
  const { judgements, relevance } = questionTrace.evaluation.input;
  const relevantCount = relevance.relevantGains.filter((gain) => gain > 0).length;
  const unreachable = judgements.filter((judgement) => judgement.coveringChunks.length === 0).length;

  return (
    <div className="space-y-8">
      <StageHeader title="Değerlendirme" stage="evaluation" component={null} durationMs={questionTrace.evaluation.durationMs}>
        <p>
          Bir parça, bir kanıt aralığının en az {formatPercentPair(config.minCoverage, config.minCoverage)[0]} kadarını
          içeriyorsa o kanıt için ilgilidir. Metrikler ayrı ayrı gösterilir ve tek bir puanda birleştirilmez. Teşhis kural
          tabanlıdır; dil modeli kullanılmaz.
        </p>
      </StageHeader>

      <section aria-labelledby="metrics-title" className="space-y-3">
        <h3 id="metrics-title" className="text-base font-semibold">
          Metrikler
        </h3>
        <ul className="grid gap-3 sm:grid-cols-3">
          {metrics.map((metric) => {
            const evaluator = REGISTRIES.evaluators.require(metric.evaluator.id);
            return (
              <li key={metric.evaluator.id} className="space-y-2 rounded-md border border-line bg-raised p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium">
                    {metric.evaluator.label}
                    {typeof metric.params.k === 'number' ? ` (k = ${metric.params.k})` : ''}
                  </span>
                  <ImplementationBadge kind={metric.evaluator.implementation} />
                </div>
                <p className={'text-2xl font-semibold tabular-nums ' + (metric.value === null ? 'text-ink-muted' : '')}>
                  <Flash value={formatMetric(metric.value)} />
                </p>
                <p className="text-xs text-ink-muted">{evaluator.description}</p>
              </li>
            );
          })}
        </ul>
        <p className="text-sm text-ink-muted">
          {question.answerable
            ? `İlgili öğe sayısı: ${formatInteger(relevantCount)}${
                unreachable > 0 ? `, bunların ${formatInteger(unreachable)} tanesi hiçbir parçada yeterince yer almayan (kesilmiş) kanıt` : ''
              }. Metrikler sistemin sunduğu sıralamaya göre hesaplanır${
                questionTrace.ranking.output.abstained ? '; sistem hiçbir şey sunmadığı için sıralama boş' : ''
              }.`
            : 'Cevabı kaynaklarda olmayan bir soruda ilgili öğe yoktur; bu yüzden metrikler tanımsızdır ve ortalamaya katılmaz. Sistemin doğru davranıp davranmadığını teşhis söyler.'}
        </p>
      </section>

      <section aria-labelledby="diagnosis-title" className="space-y-3">
        <h3 id="diagnosis-title" className="text-base font-semibold">
          Teşhis
        </h3>
        <ol className="space-y-3">
          {diagnoses.map((diagnosis) => {
            const judgement = diagnosis.evidenceIndex === null ? undefined : judgements[diagnosis.evidenceIndex];
            const span = diagnosis.evidenceIndex === null ? undefined : question.evidence[diagnosis.evidenceIndex];
            const rule = REGISTRIES.diagnosisRules.get(diagnosis.ruleId);
            return (
              <li key={`${diagnosis.ruleId}-${diagnosis.evidenceIndex}`} className="space-y-3 rounded-md border border-line bg-raised p-3">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-medium">
                    {diagnosis.evidenceIndex === null ? 'Soru' : `${diagnosis.evidenceIndex + 1}. kanıt`}
                  </span>
                  <DiagnosisBadge code={diagnosis.code} />
                  <span className="text-ink-muted">Aşama: {STAGE_LABEL[diagnosis.stage]}</span>
                </div>
                <p className="text-sm">{diagnosis.summary}</p>
                {span && judgement && diagnosis.evidenceIndex !== null && (
                  <RevealEvidenceButton span={span} index={diagnosis.evidenceIndex}>
                    <span className="block space-y-1 border-l-2 border-accent px-3 py-1.5 text-sm">
                      <span className="block">“{span.quote}”</span>
                      <span className="block text-xs text-ink-muted">
                        {getSource(span.sourceId)?.title}. En iyi kapsama{' '}
                        {formatPercentPair(judgement.bestCoverage, config.minCoverage)[0]}
                        {judgement.bestChunk ? ` (${describeChunk(judgement.bestChunk)})` : ''};{' '}
                        {formatInteger(judgement.coveringChunks.length)} parça yeterince kapsıyor. Kaynakta göstermek için tıkla.
                      </span>
                    </span>
                  </RevealEvidenceButton>
                )}
                {rule && (
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                    <span>Kural: {rule.label}</span>
                    <ImplementationBadge kind={rule.implementation} />
                    <span className="basis-full">{rule.description}</span>
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
