import { m } from 'motion/react';
import { buildPrompt } from '../../../core/generators/prompt';
import { describeChunk, formatPercent } from '../../../core/pipeline/format';
import type { QueryTrace, QuestionTrace } from '../../../core/pipeline/trace';
import { EASE } from '../../../ui/motion/tokens';
import { ANSWER_COPY } from '../../copy';
import { RevealEvidenceButton, StageHeader, ToneBadge, useRevealRange } from '../parts';

/**
 * The answer written from the presented chunks, with every sentence traced
 * back to its chunk and source range, and (for evaluation questions) checked
 * against the evidence spans.
 */
export function GenerationView({ trace, questionTrace }: { trace: QueryTrace; questionTrace: QuestionTrace | null }) {
  const { output, component, durationMs } = trace.generation;
  const presented = trace.ranking.output.presented;
  const reveal = useRevealRange();
  const check = questionTrace?.evaluation.output.answer ?? null;

  const abstainText =
    output.reason === 'no-context'
      ? 'Sıralama aşaması hiç parça sunmadığı için üretici cevap kurmadı ve “yeterli bilgi yok” dedi.'
      : `Sunulan ${presented.length} parçadaki ${output.consideredSentences} cümlenin hiçbiri soruyu yeterince desteklemedi; üretici “yeterli bilgi yok” dedi.`;

  return (
    <div className="space-y-6">
      <StageHeader title="Yanıt üretimi" stage="generation" component={component} durationMs={durationMs}>
        <p>
          Cevap yalnızca sunulan parçalardaki cümlelerden kurulur. Her cümle, sorgu terimlerinin ne kadarını (nadir terimler
          daha ağırlıklı) içerdiğine göre puanlanır; en iyi destekleyenler kaynaktaki sırasıyla yazılır ve [n] ile hangi
          parçadan geldikleri gösterilir. Yeni cümle yazılmadığı için cevap kaynakta olmayan bir şey söyleyemez.
        </p>
      </StageHeader>

      <m.section
        key={trace.query + output.text}
        aria-labelledby="answer-title"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [...EASE.standard] }}
        className={'space-y-3 rounded-lg border p-4 ' + (output.abstained ? 'border-warning bg-warning-soft' : 'border-line bg-raised shadow-card')}
      >
        <h3 id="answer-title" className="text-base font-semibold">
          Cevap
        </h3>
        {output.abstained ? (
          <p className="text-sm">
            <strong>Yeterli bilgi yok.</strong> {abstainText}
          </p>
        ) : (
          <p className="text-base leading-relaxed">{output.text}</p>
        )}
        {check && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <ToneBadge tone={ANSWER_COPY[check.verdict].tone}>{ANSWER_COPY[check.verdict].label}</ToneBadge>
            <span className="text-ink-muted">{ANSWER_COPY[check.verdict].explanation}</span>
          </div>
        )}
      </m.section>

      {output.sentences.length > 0 && (
        <section aria-labelledby="sentences-title" className="space-y-3">
          <h3 id="sentences-title" className="text-base font-semibold">
            Cümlelerin kaynağı
          </h3>
          <ol className="space-y-2">
            {output.sentences.map((sentence) => {
              const candidate = presented[sentence.citation - 1];
              return (
                <li key={`${sentence.chunkId}-${sentence.range.start}`} className="space-y-1.5 rounded-md border border-line bg-raised p-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
                    <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="font-semibold tabular-nums">[{sentence.citation}]</span>
                      <span>{candidate ? describeChunk(candidate.chunk) : sentence.sourceTitle}</span>
                      <span className="text-ink-muted tabular-nums">destek {formatPercent(sentence.score)}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => reveal(sentence.sourceId, sentence.range, `Cevaptaki [${sentence.citation}] cümlesi`)}
                      className="shrink-0 rounded-sm text-sm font-medium text-accent underline decoration-1 underline-offset-2 hover:decoration-2"
                    >
                      Kaynakta göster
                    </button>
                  </div>
                  <p className="text-sm">{sentence.text}</p>
                  <p className="text-xs text-ink-muted">Eşleşen terimler: {sentence.matchedTerms.join(', ')}</p>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {questionTrace && questionTrace.question.answerable && check && (
        <section aria-labelledby="answer-evidence-title" className="space-y-3">
          <h3 id="answer-evidence-title" className="text-base font-semibold">
            Kanıtla karşılaştırma
          </h3>
          <p className="text-sm text-ink-muted">
            Elle yazılmış referans cevap: <span className="text-ink">{questionTrace.question.answer}</span>
          </p>
          <ul className="space-y-2">
            {questionTrace.question.evidence.map((span, index) => (
              <li key={`${span.sourceId}-${span.start}`}>
                <RevealEvidenceButton span={span} index={index}>
                  <span className="flex flex-wrap items-baseline gap-2 px-2 py-1.5 text-sm">
                    <ToneBadge tone={check.evidenceInAnswer[index] ? 'success' : 'warning'}>
                      {check.evidenceInAnswer[index] ? 'Cevapta alıntılandı' : 'Cevapta yok'}
                    </ToneBadge>
                    <span>
                      {index + 1}. kanıt: “{span.quote}”
                    </span>
                  </span>
                </RevealEvidenceButton>
              </li>
            ))}
          </ul>
        </section>
      )}

      {presented.length > 0 && (
        <details className="group rounded-md border border-line">
          <summary className="cursor-pointer rounded-md px-3 py-2 text-sm font-medium hover:bg-sunken">
            Bir dil modeline gidecek istem
          </summary>
          <div className="space-y-2 border-t border-line p-3">
            <p className="text-xs text-ink-muted">
              Aynı parçalar bir dil modeline verilseydi istem böyle olurdu. Mercek bunu yalnızca gösterir; hiçbir yere göndermez.
            </p>
            <pre tabIndex={0} aria-label="Dil modeline gidecek istem" className="relative max-h-72 overflow-auto rounded-md bg-sunken p-3 font-mono text-xs whitespace-pre-wrap">
              {buildPrompt(trace.query, presented)}
            </pre>
          </div>
        </details>
      )}
    </div>
  );
}
