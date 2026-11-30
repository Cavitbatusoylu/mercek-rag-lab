import { describe, expect, it } from 'vitest';
import { resolveConfig } from '../core/pipeline/config';
import { runQuestion } from '../core/pipeline/pipeline';
import { EVAL_SET } from '../data/evalSet';
import { compareQuestion, compareReports } from './compare';
import { buildComparisonExport, comparisonToJson, comparisonToMarkdown, EXPORT_FORMAT } from './exportComparison';
import { formatDelta, formatMetric } from './format';
import { DEFAULT_CONFIG, getCorpus, getQuestion, getReport, REGISTRIES, STRUCTURAL_CONFIG } from './runs';

const trace = (config: typeof DEFAULT_CONFIG, id: string) => runQuestion(getCorpus(config), getQuestion(id)!);

describe('compareQuestion', () => {
  it('with the same chunking, follows each chunk to its rank on the other side', () => {
    const narrow = resolveConfig(REGISTRIES, { chunker: { id: 'structural' }, k: 1, minScore: 0 });
    const wide = resolveConfig(REGISTRIES, { chunker: { id: 'structural' }, k: 5, minScore: 0 });
    const comparison = compareQuestion(trace(narrow, 'q22'), trace(wide, 'q22'));
    expect(comparison.sameChunking).toBe(true);
    expect(comparison.a.results).toHaveLength(1);
    expect(comparison.b.results).toHaveLength(5);
    for (const result of comparison.b.results) {
      expect(result.otherRank).toBe(result.rank); // same index, same ranking
      expect(result.otherPresented).toBe(result.rank === 1);
    }
    const recall = comparison.metrics.find((m) => m.evaluator.id === 'recall-at-k')!;
    expect(recall.delta).toBe((recall.b ?? 0) - (recall.a ?? 0));
    expect(comparison.diagnoses.some((d) => d.changed)).toBe(true);
  });

  it('with different chunkings, does not pretend chunks can be matched', () => {
    const comparison = compareQuestion(trace(DEFAULT_CONFIG, 'q11'), trace(STRUCTURAL_CONFIG, 'q11'));
    expect(comparison.sameChunking).toBe(false);
    for (const result of [...comparison.a.results, ...comparison.b.results]) {
      expect(result.otherRank).toBeUndefined();
      expect(result.otherPresented).toBeUndefined();
    }
  });

  it('marks relevance with the same rule as the metrics', () => {
    const comparison = compareQuestion(trace(STRUCTURAL_CONFIG, 'q11'), trace(STRUCTURAL_CONFIG, 'q11'));
    expect(comparison.a.results[0]!.gain).toBeGreaterThan(0);
    expect(comparison.metrics.every((m) => m.delta === 0)).toBe(true);
    expect(comparison.diagnoses.every((d) => !d.changed)).toBe(true);
  });

  it('pairs the question-level outcome of an unanswerable question', () => {
    const silent = resolveConfig(REGISTRIES, { minScore: 20 });
    const comparison = compareQuestion(trace(DEFAULT_CONFIG, 'q30'), trace(silent, 'q30'));
    expect(comparison.diagnoses).toEqual([{ evidenceIndex: null, a: 'false-evidence', b: 'correctly-abstained', changed: true }]);
    expect(comparison.b.results).toEqual([]);
    expect(comparison.metrics.every((m) => m.a === null && m.b === null && m.delta === null)).toBe(true);
  });

  it('refuses traces of different questions', () => {
    expect(() => compareQuestion(trace(DEFAULT_CONFIG, 'q01'), trace(DEFAULT_CONFIG, 'q02'))).toThrow();
  });
});

describe('compareReports', () => {
  const report = compareReports(getReport(DEFAULT_CONFIG), getReport(STRUCTURAL_CONFIG));

  it('compares the metric means and the diagnosis counts of the whole set', () => {
    expect(report.questionCount).toBe(EVAL_SET.length);
    for (const metric of report.metrics) {
      expect(metric.delta).toBeCloseTo((metric.b ?? 0) - (metric.a ?? 0), 12);
      expect(metric.definedForA).toBe(25);
    }
    const total = (side: 'a' | 'b') => report.diagnosisCounts.reduce((sum, c) => sum + c[side], 0);
    expect(total('a')).toBe(total('b'));
  });

  it('lists exactly the questions whose diagnoses differ', () => {
    const a = getReport(DEFAULT_CONFIG);
    const b = getReport(STRUCTURAL_CONFIG);
    const expected = a.questions
      .filter((t, i) => t.evaluation.output.diagnoses.map((d) => d.code).join() !== b.questions[i]!.evaluation.output.diagnoses.map((d) => d.code).join())
      .map((t) => t.question.id);
    expect(report.changedQuestions.map((q) => q.question.id)).toEqual(expected);
    expect(compareReports(a, a).changedQuestions).toEqual([]);
  });
});

describe('comparison export', () => {
  const comparison = compareQuestion(trace(DEFAULT_CONFIG, 'q14'), trace(STRUCTURAL_CONFIG, 'q14'));
  const report = compareReports(getReport(DEFAULT_CONFIG), getReport(STRUCTURAL_CONFIG));
  const data = buildComparisonExport(REGISTRIES, comparison, report, 'https://example.test/#/lab/compare', new Date('2026-11-28T12:00:00Z'));

  it('JSON keeps raw values and the exact configurations', () => {
    const parsed = JSON.parse(comparisonToJson(data));
    expect(parsed.format).toBe(EXPORT_FORMAT);
    expect(parsed.exportedAt).toBe('2026-11-28T12:00:00.000Z');
    expect(parsed.a.config).toEqual(DEFAULT_CONFIG);
    expect(parsed.b.config).toEqual(STRUCTURAL_CONFIG);
    expect(parsed.a.results.length).toBe(comparison.a.results.length);
    expect(parsed.a.metrics['recall-at-k']).toBe(comparison.metrics[0]!.a);
    expect(parsed.note).toContain('kaynak numarasıyla alıntılanır');
  });

  it('Markdown shows the same numbers in Turkish format', () => {
    const markdown = comparisonToMarkdown(data);
    expect(markdown).toContain('# Mercek RAG Lab: yan yana deney');
    expect(markdown).toContain(comparison.question.question);
    for (const metric of report.metrics) {
      expect(markdown).toContain(`| ${metric.evaluator.label} | ${formatMetric(metric.a)} | ${formatMetric(metric.b)} | ${formatDelta(metric.delta)} |`);
    }
    expect(markdown).toContain('karşılaştırılamaz');
    expect(markdown).toContain('1.200'); // Turkish digit grouping
    expect(markdown).not.toMatch(/(?<![\d:v])0\.\d/); // no English decimals such as "0.800" (the version "v0.1" aside)
  });
});

describe('lab number formats', () => {
  it('formats metrics, undefined values and signed differences', () => {
    expect(formatMetric(0.8)).toBe('0,800');
    expect(formatMetric(null)).toBe('tanımsız');
    expect(formatDelta(0.04)).toBe('+0,040');
    expect(formatDelta(-0.04)).toBe('−0,040');
    expect(formatDelta(-0.0001)).toBe('0,000');
    expect(formatDelta(null)).toBe('—');
  });
});
