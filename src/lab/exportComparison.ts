import type { PipelineConfig } from '../core/pipeline/config';
import { describeChunk, formatScore, formatScorePair } from '../core/pipeline/format';
import type { CoreRegistries } from '../core/registry';
import type { CharRange, DiagnosisCode } from '../core/types';
import type { QuestionComparison, ReportComparison, Side } from './compare';
import { DIAGNOSIS_COPY } from './copy';
import { describeConfig, type ConfigDescription } from './describe';
import { formatDelta, formatMetric } from './format';

/**
 * Export of a side-by-side experiment. The JSON form keeps raw numbers and
 * the exact configurations (so the run can be repeated); the Markdown form
 * is the same content as readable Turkish tables.
 */

export const EXPORT_FORMAT = 'mercek-rag-lab/comparison';
export const EXPORT_FORMAT_VERSION = 1;

export interface ExportedResult {
  readonly rank: number;
  readonly chunkId: string;
  readonly sourceId: string;
  readonly location: string;
  readonly range: CharRange;
  readonly score: number;
  readonly relevanceGain: number;
  readonly rankInOtherConfig: number | null | undefined;
  readonly text: string;
}

export interface ExportedSide {
  readonly config: PipelineConfig;
  readonly description: ConfigDescription;
  readonly abstained: boolean;
  readonly topScore: number | null;
  readonly candidateCount: number;
  readonly results: readonly ExportedResult[];
  readonly metrics: Readonly<Record<string, number | null>>;
  readonly diagnoses: readonly { readonly evidenceIndex: number | null; readonly code: DiagnosisCode; readonly summary: string }[];
}

export interface ComparisonExport {
  readonly format: typeof EXPORT_FORMAT;
  readonly formatVersion: typeof EXPORT_FORMAT_VERSION;
  readonly exportedAt: string;
  readonly link: string;
  readonly note: string;
  readonly question: { readonly id: string; readonly text: string; readonly answerable: boolean; readonly referenceAnswer: string | null };
  readonly sameChunking: boolean;
  readonly a: ExportedSide;
  readonly b: ExportedSide;
  readonly evaluationSet: {
    readonly questionCount: number;
    readonly metrics: readonly { readonly id: string; readonly label: string; readonly a: number | null; readonly b: number | null; readonly delta: number | null }[];
    readonly diagnosisCounts: readonly { readonly code: DiagnosisCode; readonly a: number; readonly b: number }[];
    readonly changedQuestionIds: readonly string[];
  };
}

const NOTE =
  'Bu sonuçlar Mercek RAG Lab ile tarayıcıda hesaplandı. Metrikler getirimi değerlendirir; cevaplar sunulan parçalardaki cümlelerden kaynak numarasıyla alıntılanır.';

function exportSide(registries: CoreRegistries, comparison: QuestionComparison, side: Side): ExportedSide {
  const { config, trace, results } = comparison[side];
  return {
    config,
    description: describeConfig(registries, config),
    abstained: trace.ranking.output.abstained,
    topScore: trace.ranking.output.topScore,
    candidateCount: trace.retrieval.output.candidates.length,
    results: results.map((result) => ({
      rank: result.rank,
      chunkId: result.chunk.id,
      sourceId: result.chunk.metadata.sourceId,
      location: describeChunk(result.chunk),
      range: { start: result.chunk.metadata.range.start, end: result.chunk.metadata.range.end },
      score: result.score,
      relevanceGain: result.gain,
      rankInOtherConfig: result.otherRank,
      text: result.chunk.text,
    })),
    metrics: Object.fromEntries(trace.evaluation.output.metrics.map((m) => [m.evaluator.id, m.value])),
    diagnoses: trace.evaluation.output.diagnoses.map((d) => ({ evidenceIndex: d.evidenceIndex, code: d.code, summary: d.summary })),
  };
}

export function buildComparisonExport(
  registries: CoreRegistries,
  comparison: QuestionComparison,
  report: ReportComparison,
  link: string,
  exportedAt: Date,
): ComparisonExport {
  const { question } = comparison;
  return {
    format: EXPORT_FORMAT,
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt: exportedAt.toISOString(),
    link,
    note: NOTE,
    question: { id: question.id, text: question.question, answerable: question.answerable, referenceAnswer: question.answer },
    sameChunking: comparison.sameChunking,
    a: exportSide(registries, comparison, 'a'),
    b: exportSide(registries, comparison, 'b'),
    evaluationSet: {
      questionCount: report.questionCount,
      metrics: report.metrics.map((m) => ({ id: m.evaluator.id, label: m.evaluator.label, a: m.a, b: m.b, delta: m.delta })),
      diagnosisCounts: report.diagnosisCounts,
      changedQuestionIds: report.changedQuestions.map((q) => q.question.id),
    },
  };
}

export function comparisonToJson(data: ComparisonExport): string {
  return `${JSON.stringify(data, null, 2)}\n`;
}

/** Pipes and line breaks would break a Markdown table cell. */
function cell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ');
}

function table(header: readonly string[], rows: readonly (readonly string[])[]): string {
  const line = (cells: readonly string[]) => `| ${cells.map(cell).join(' | ')} |`;
  return [line(header), line(header.map(() => '---')), ...rows.map(line)].join('\n');
}

function configLines(label: string, description: ConfigDescription): string[] {
  const params = (items: ConfigDescription['settings']) => items.map((p) => `${p.label}: ${p.value}`).join('; ');
  return [
    `**${label}**`,
    '',
    `- Parçalama: ${description.chunker.label} (${params(description.chunker.params)})`,
    `- Getirim: ${description.retriever.label} (${params(description.retriever.params)})`,
    `- ${params(description.settings)}`,
  ];
}

function rankElsewhere(value: number | null | undefined): string {
  if (value === undefined) return 'karşılaştırılamaz';
  return value === null ? 'aday değil' : `${value}.`;
}

function resultsSection(label: string, other: string, side: ExportedSide): string[] {
  if (side.abstained) {
    const [score, threshold] = formatScorePair(side.topScore ?? 0, side.config.minScore);
    const detail = side.topScore === null ? 'hiç aday yok' : `en iyi skor ${score}, eşik ${threshold}`;
    return [`### ${label}`, '', `Sistem “yeterli bilgi yok” dedi (${detail}).`];
  }
  return [
    `### ${label}`,
    '',
    table(
      ['Sıra', 'Parça', 'Skor', 'Alaka', `${other} tarafında sıra`],
      side.results.map((r) => [
        `${r.rank}`,
        r.location,
        formatScore(r.score),
        r.relevanceGain > 0 ? `ilgili (${formatMetric(r.relevanceGain)})` : 'ilgisiz',
        rankElsewhere(r.rankInOtherConfig),
      ]),
    ),
  ];
}

const diagnosisLabel = (code: DiagnosisCode | undefined) => (code ? DIAGNOSIS_COPY[code].label : '—');

export function comparisonToMarkdown(data: ComparisonExport): string {
  const metricIds = Object.keys(data.a.metrics);
  const labels = new Map(data.evaluationSet.metrics.map((m) => [m.id, m.label]));
  const evidenceIndexes = [...new Set([...data.a.diagnoses, ...data.b.diagnoses].map((d) => d.evidenceIndex))];
  const codeOf = (side: ExportedSide, index: number | null) => side.diagnoses.find((d) => d.evidenceIndex === index)?.code;

  const lines = [
    '# Mercek RAG Lab: yan yana deney',
    '',
    `> ${data.note}`,
    '',
    `- Soru (${data.question.id}): ${data.question.text}`,
    `- Referans cevap (elle yazıldı): ${data.question.referenceAnswer ?? 'cevap kaynaklarda yok'}`,
    `- Dışa aktarıldı: ${data.exportedAt}`,
    `- Bağlantı: ${data.link}`,
    '',
    '## Yapılandırmalar',
    '',
    ...configLines('A', data.a.description),
    '',
    ...configLines('B', data.b.description),
    '',
    '## Bu sorunun metrikleri',
    '',
    table(
      ['Metrik', 'A', 'B', 'Fark (B − A)'],
      metricIds.map((id) => {
        const a = data.a.metrics[id] ?? null;
        const b = data.b.metrics[id] ?? null;
        return [labels.get(id) ?? id, formatMetric(a), formatMetric(b), formatDelta(a === null || b === null ? null : b - a)];
      }),
    ),
    '',
    '## Teşhis',
    '',
    table(
      ['Kanıt', 'A', 'B'],
      evidenceIndexes.map((index) => [
        index === null ? 'soru' : `${index + 1}. kanıt`,
        diagnosisLabel(codeOf(data.a, index)),
        diagnosisLabel(codeOf(data.b, index)),
      ]),
    ),
    '',
    '## Sunulan sonuçlar',
    '',
    data.sameChunking
      ? 'İki yapılandırma kaynakları aynı biçimde parçalıyor; parçalar sıra sıra karşılaştırılabilir.'
      : 'Yapılandırmalar kaynakları farklı parçalıyor; aynı kimlikli parçalar farklı metinlerdir, bu yüzden sıralar parça parça karşılaştırılamaz.',
    '',
    ...resultsSection('A', 'B', data.a),
    '',
    ...resultsSection('B', 'A', data.b),
    '',
    `## Tüm değerlendirme seti (${data.evaluationSet.questionCount} soru)`,
    '',
    table(
      ['Metrik (ortalama)', 'A', 'B', 'Fark (B − A)'],
      data.evaluationSet.metrics.map((m) => [m.label, formatMetric(m.a), formatMetric(m.b), formatDelta(m.delta)]),
    ),
    '',
    table(
      ['Teşhis', 'A', 'B'],
      data.evaluationSet.diagnosisCounts.map((c) => [DIAGNOSIS_COPY[c.code].label, `${c.a}`, `${c.b}`]),
    ),
    '',
    data.evaluationSet.changedQuestionIds.length > 0
      ? `Teşhisi değişen sorular: ${data.evaluationSet.changedQuestionIds.join(', ')}`
      : 'Hiçbir sorunun teşhisi değişmedi.',
    '',
  ];
  return lines.join('\n');
}
