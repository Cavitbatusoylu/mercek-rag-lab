import { resolveConfig, type PipelineConfig } from '../core/pipeline/config';
import { ANSWER_VERDICTS, type EvaluationReport } from '../core/pipeline/trace';
import type { DiagnosisCode, QuestionTag } from '../core/types';
import { ANSWER_COPY, DIAGNOSIS_COPY, DIAGNOSIS_ORDER, TAG_LABEL } from './copy';
import { describeConfig } from './describe';
import { formatMetric } from './format';
import { getReport, REGISTRIES } from './runs';

/**
 * The evaluation results published in docs/evaluation.md. The document is
 * generated from this module (npm run eval:report) and a test fails when the
 * committed file no longer matches, so the published numbers are always the
 * numbers the code computes. Durations and dates are left out on purpose:
 * they would make the file change on every run.
 */

export interface ReportVariant {
  readonly id: string;
  readonly label: string;
  readonly config: PipelineConfig;
}

const bm25 = (params: Record<string, unknown>) => ({ id: 'bm25', params });

export const REPORT_VARIANTS: readonly ReportVariant[] = [
  { id: 'fixed', label: 'Sabit boyut (varsayılan)', config: resolveConfig(REGISTRIES) },
  { id: 'fixed-stem', label: 'Sabit boyut + ek kırpma', config: resolveConfig(REGISTRIES, { retriever: bm25({ stemming: true }) }) },
  { id: 'structural', label: 'Yapısal', config: resolveConfig(REGISTRIES, { chunker: { id: 'structural' } }) },
  {
    id: 'structural-stem',
    label: 'Yapısal + ek kırpma',
    config: resolveConfig(REGISTRIES, { chunker: { id: 'structural' }, retriever: bm25({ stemming: true }) }),
  },
  {
    id: 'structural-stem-fold',
    label: 'Yapısal + ek kırpma + aksan katlama',
    config: resolveConfig(REGISTRIES, {
      chunker: { id: 'structural' },
      retriever: bm25({ stemming: true, foldDiacritics: true }),
    }),
  },
  {
    id: 'structural-naive',
    label: 'Yapısal + JavaScript küçük harf',
    config: resolveConfig(REGISTRIES, { chunker: { id: 'structural' }, retriever: bm25({ casing: 'naive' }) }),
  },
  {
    id: 'structural-proximity',
    label: 'Yapısal + terim yakınlığı',
    config: resolveConfig(REGISTRIES, { chunker: { id: 'structural' }, reranker: { id: 'proximity' } }),
  },
  {
    id: 'structural-tfidf',
    label: 'Yapısal + TF-IDF',
    config: resolveConfig(REGISTRIES, { chunker: { id: 'structural' }, retriever: { id: 'tfidf' } }),
  },
  {
    id: 'structural-lsa',
    label: 'Yapısal + LSA',
    config: resolveConfig(REGISTRIES, { chunker: { id: 'structural' }, retriever: { id: 'lsa' } }),
  },
  {
    id: 'structural-hybrid',
    label: 'Yapısal + hibrit (BM25 + LSA)',
    config: resolveConfig(REGISTRIES, { chunker: { id: 'structural' }, retriever: { id: 'hybrid' } }),
  },
];

const REPORT_TAGS: readonly QuestionTag[] = [
  'lexical',
  'morphology',
  'casing',
  'diacritics',
  'paraphrase',
  'numeric',
  'table',
  'multi-evidence',
  'cross-source',
];

export interface VariantSummary {
  readonly variant: ReportVariant;
  readonly report: EvaluationReport;
  readonly spans: number;
  readonly found: number;
  readonly chunks: number;
  readonly vocabulary: number | null;
  readonly tags: readonly { readonly tag: QuestionTag; readonly spans: number; readonly found: number }[];
  /** Best score among unanswerable questions and the lowest best score among answerable ones. */
  readonly threshold: { readonly unanswerableMax: number | null; readonly answerableMin: number | null };
}

function topScoreOf(trace: EvaluationReport['questions'][number]): number | null {
  return trace.ranking.output.topScore;
}

function extreme(values: readonly (number | null)[], pick: (a: number, b: number) => number): number | null {
  const defined = values.filter((value): value is number => value !== null);
  return defined.length === 0 ? null : defined.reduce(pick);
}

export function summarizeVariant(variant: ReportVariant): VariantSummary {
  const report = getReport(variant.config);
  const answerable = report.questions.filter((trace) => trace.question.answerable);
  const unanswerable = report.questions.filter((trace) => !trace.question.answerable);
  const spans = answerable.reduce((sum, trace) => sum + trace.question.evidence.length, 0);
  const tags = REPORT_TAGS.map((tag) => {
    let tagSpans = 0;
    let tagFound = 0;
    for (const trace of answerable) {
      if (!trace.question.tags.includes(tag)) continue;
      for (const diagnosis of trace.evaluation.output.diagnoses) {
        tagSpans += 1;
        if (diagnosis.code === 'found') tagFound += 1;
      }
    }
    return { tag, spans: tagSpans, found: tagFound };
  });
  return {
    variant,
    report,
    spans,
    found: report.diagnosisCounts.found,
    chunks: report.corpus.chunking.output.chunks.length,
    vocabulary: report.corpus.indexing.output.stats?.vocabularySize ?? null,
    tags,
    threshold: {
      unanswerableMax: extreme(unanswerable.map(topScoreOf), (a, b) => Math.max(a, b)),
      answerableMin: extreme(answerable.map(topScoreOf), (a, b) => Math.min(a, b)),
    },
  };
}

const metricMean = (report: EvaluationReport, id: string): number | null =>
  report.metrics.find((metric) => metric.evaluator.id === id)?.mean ?? null;

const row = (cells: readonly string[]) => `| ${cells.join(' | ')} |`;
/** Numeric columns are right-aligned; `left` lists the text columns. */
const divider = (count: number, left: readonly number[] = [0]) =>
  row(Array.from({ length: count }, (_, index) => (left.includes(index) ? '---' : '---:')));
const escapeCell = (text: string) => text.replaceAll('|', '\\|');
const score = (value: number | null) => (value === null ? '—' : formatMetric(value));

export function renderEvaluationReport(): string {
  const summaries = REPORT_VARIANTS.map(summarizeVariant);
  const [first] = summaries;
  if (!first) throw new Error('No report variants');
  const questionCount = first.report.questions.length;
  const answerableCount = first.report.questions.filter((trace) => trace.question.answerable).length;
  const metricIds = first.report.metrics.map((metric) => metric.evaluator.id);
  const metricLabels = first.report.metrics.map((metric) => metric.evaluator.label);

  const out: string[] = [];
  out.push('# Değerlendirme sonuçları');
  out.push('');
  out.push(
    '> Bu dosya `npm run eval:report` ile üretilir; elle düzenlemeyin. Testler dosyanın koddan',
    '> hesaplanan sonuçlarla birebir aynı olduğunu denetler (`src/lab/evaluationReport.test.ts`).',
    '> Laboratuvarda aynı sayılar tarayıcıda yeniden hesaplanır.',
  );
  out.push('');
  out.push(
    `Değerlendirme seti ${questionCount} sorudan oluşur: ${answerableCount} sorunun cevabı kaynaklarda`,
    `vardır (${first.spans} kanıt aralığı), ${questionCount - answerableCount} sorunun yoktur. Getirim`,
    '(retrieval) metriklerle ve kanıt teşhisiyle, üretilen cevap ise kanıt aralıklarından alıntı yapıp',
    'yapmadığıyla değerlendirilir. Cevaplar, sunulan parçalardaki cümleleri alıntılayan üreticiyle kurulur.',
    'Set küçüktür ve tek bir konuyu (arıcılık) kapsar; buradaki farklar genelleme için değil, laboratuvarda',
    'neyin neyi değiştirdiğini görmek içindir.',
  );
  out.push('');

  out.push('## Yapılandırmalar');
  out.push('');
  out.push('Belirtilmeyen her ayar varsayılandır: k = 5, yeterli kapsama %80, Türkçe küçük harf, BM25 k1 = 1,2 ve');
  out.push('b = 0,75, LSA 24 boyut, RRF k = 60. “Yeterli bilgi yok” eşiği getiricinin skor ölçeğine göre değişir:');
  out.push('BM25 için 3, TF-IDF için 0,1, LSA ve hibrit için 0,5. Yanıt üretici en fazla 2 cümle alır, cümle');
  out.push('desteği eşiği 0,4’tür.');
  out.push('');
  out.push(row(['Yapılandırma', 'Parçalayıcı', 'Getirici', 'Analiz', 'Yeniden sıralama', 'Parça sayısı', 'Sözlük']));
  out.push(divider(7, [0, 1, 2, 3, 4]));
  for (const summary of summaries) {
    const description = describeConfig(REGISTRIES, summary.variant.config);
    const params = summary.variant.config.retriever.params;
    const retrieverParams = [
      `küçük harf: ${params.casing === 'naive' ? 'JavaScript' : params.casing === 'none' ? 'kapalı' : 'Türkçe'}`,
      `aksan katlama: ${params.foldDiacritics === true ? 'açık' : 'kapalı'}`,
      `ek kırpma: ${params.stemming === true ? 'açık' : 'kapalı'}`,
    ].join(', ');
    out.push(
      row([
        summary.variant.label,
        description.chunker.label,
        escapeCell(description.retriever.label),
        escapeCell(retrieverParams),
        escapeCell(description.reranker.label),
        String(summary.chunks),
        summary.vocabulary === null ? '—' : String(summary.vocabulary),
      ]),
    );
  }
  out.push('');

  out.push('## Metrikler');
  out.push('');
  out.push('Ortalamalar metriğin tanımlı olduğu sorular üzerinden alınır; metrikler tek bir puanda birleştirilmez.');
  out.push('');
  out.push(row(['Yapılandırma', ...metricLabels, 'Bulunan kanıt']));
  out.push(divider(metricLabels.length + 2));
  for (const summary of summaries) {
    out.push(
      row([
        summary.variant.label,
        ...metricIds.map((id) => formatMetric(metricMean(summary.report, id))),
        `${summary.found} / ${summary.spans}`,
      ]),
    );
  }
  out.push('');

  out.push('## Hata teşhisi');
  out.push('');
  out.push('Cevaplanabilir sorularda kanıt aralığı başına, cevapsız sorularda soru başına bir sonuç.');
  out.push('');
  const codes: readonly DiagnosisCode[] = DIAGNOSIS_ORDER;
  out.push(row(['Yapılandırma', ...codes.map((code) => DIAGNOSIS_COPY[code].label)]));
  out.push(divider(codes.length + 1));
  for (const summary of summaries) {
    out.push(row([summary.variant.label, ...codes.map((code) => String(summary.report.diagnosisCounts[code]))]));
  }
  out.push('');

  out.push('## Yanıt üretimi');
  out.push('');
  out.push(
    'Soru başına bir sonuç. Cevaptaki bir cümle bir kanıt aralığıyla örtüşüyorsa o kanıt cevapta alıntılanmış',
    'sayılır. Üretici, sıralama parça sunsa bile hiçbir cümle soruyu yeterince desteklemiyorsa “yeterli bilgi',
    'yok” der; cevapsız sorularda bu ikinci bir güvenlik ağıdır.',
  );
  out.push('');
  out.push(row(['Yapılandırma', ...ANSWER_VERDICTS.map((verdict) => ANSWER_COPY[verdict].label)]));
  out.push(divider(ANSWER_VERDICTS.length + 1));
  for (const summary of summaries) {
    out.push(row([summary.variant.label, ...ANSWER_VERDICTS.map((verdict) => String(summary.report.answerCounts[verdict]))]));
  }
  out.push('');

  out.push('## Soru etiketlerine göre bulunan kanıtlar');
  out.push('');
  out.push(row(['Etiket', ...summaries.map((summary) => summary.variant.label)]));
  out.push(divider(summaries.length + 1));
  for (const [index, tag] of REPORT_TAGS.entries()) {
    out.push(
      row([
        `${TAG_LABEL[tag]} (\`${tag}\`)`,
        ...summaries.map((summary) => {
          const outcome = summary.tags[index]!;
          return `${outcome.found} / ${outcome.spans}`;
        }),
      ]),
    );
  }
  out.push('');

  out.push('## “Yeterli bilgi yok” eşiği');
  out.push('');
  out.push(
    'Eşik tek bir skordur. Cevapsız soruların en yüksek skoru cevaplanabilir soruların en düşük skorundan',
    'büyükse hiçbir eşik iki grubu tam ayıramaz. Skorlar getiriciye göre farklı ölçektedir; satırlar yalnızca',
    'kendi içinde karşılaştırılmalıdır.',
  );
  out.push('');
  out.push(row(['Yapılandırma', 'Cevapsız soruların en yüksek skoru', 'Cevaplanabilir soruların en düşük skoru', 'Tam ayrılabilir mi?']));
  out.push(divider(4, [0, 3]));
  for (const summary of summaries) {
    const { unanswerableMax, answerableMin } = summary.threshold;
    const separable =
      unanswerableMax === null || answerableMin === null ? '—' : unanswerableMax < answerableMin ? 'evet' : 'hayır';
    out.push(row([summary.variant.label, score(unanswerableMax), score(answerableMin), separable]));
  }
  out.push('');

  const baseline = summaries.find((summary) => summary.variant.id === 'structural') ?? first;
  out.push(`## Soru soru sonuçlar: ${baseline.variant.label}`);
  out.push('');
  out.push(row(['Soru', 'Metin', 'En iyi skor', ...metricLabels, 'Teşhis', 'Cevap']));
  out.push(divider(metricLabels.length + 5, [0, 1, metricLabels.length + 3, metricLabels.length + 4]));
  for (const trace of baseline.report.questions) {
    const metrics = trace.evaluation.output.metrics.map((metric) => formatMetric(metric.value));
    const diagnoses = trace.evaluation.output.diagnoses.map((diagnosis) => DIAGNOSIS_COPY[diagnosis.code].label).join(', ');
    out.push(
      row([
        trace.question.id,
        escapeCell(trace.question.question),
        score(trace.ranking.output.topScore),
        ...metrics,
        escapeCell(diagnoses),
        ANSWER_COPY[trace.evaluation.output.answer.verdict].label,
      ]),
    );
  }
  out.push('');

  out.push('## Okurken akılda tutulacaklar');
  out.push('');
  out.push(
    '- Ek kırpma heuristiktir; bazı sorularda sonucu iyileştirir, bazılarında kötüleştirir.',
    '- JavaScript’in varsayılan küçük harf dönüşümü Türkçe için hatalıdır. Bu küçük sette metrikleri',
    '  düşürmemesi onu doğru yapmaz: “I/İ” içeren sözcükler farklı terimlere dönüşür, sadece bu sorularda',
    '  sonucu değiştirmez.',
    '- Recall@k ve nDCG@k sunulan ilk k sonuca, MRR tüm aday listesine bakar. Sistem “yeterli bilgi yok”',
    '  dediğinde sunulan liste boştur ve üç metrik de 0 olur.',
    '- Örtüşen parçalarda aynı kanıtı iki parça kapsayabilir; teşhis “bulundu” derken Recall@k 1’in altında',
    '  kalabilir.',
    '- LSA vektörleri bu üç kaynaktan öğrenilir; bu kadar küçük bir derlemde “anlamsal” eşleşme sınırlıdır ve',
    '  sonuçlar TF-IDF’e yakındır. Hibrit getirimin skoru sıralara dayandığı için eşik burada neredeyse hiç',
    '  ayırt edici değildir; cevapsız soruları ayırmada yanıt üreticinin cümle desteği eşiği daha etkilidir.',
    '- Yanıt üretici yalnızca alıntı yapar: “kanıta dayalı” bir cevap, kanıt cümlesini içerir ama soruyu',
    '  her zaman tam cümleyle cevaplamaz.',
  );
  out.push('');
  return out.join('\n');
}
