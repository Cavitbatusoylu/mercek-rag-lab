import committed from '../../docs/evaluation.md?raw';
import { describe, expect, it } from 'vitest';
import { renderEvaluationReport, REPORT_VARIANTS, summarizeVariant } from './evaluationReport';

describe('docs/evaluation.md', () => {
  it('matches the results the code computes (run npm run eval:report to update)', () => {
    expect(committed).toBe(renderEvaluationReport());
  });

  it('is deterministic', () => {
    expect(renderEvaluationReport()).toBe(renderEvaluationReport());
  });
});

describe('summarizeVariant', () => {
  it('counts every evidence span exactly once per variant', () => {
    for (const variant of REPORT_VARIANTS) {
      const summary = summarizeVariant(variant);
      const counted = Object.entries(summary.report.diagnosisCounts)
        .filter(([code]) => code !== 'correctly-abstained' && code !== 'false-evidence')
        .reduce((sum, [, count]) => sum + count, 0);
      expect(counted).toBe(summary.spans);
      expect(summary.found).toBeLessThanOrEqual(summary.spans);
    }
  });

  it('uses distinct configurations', () => {
    const keys = REPORT_VARIANTS.map((variant) => JSON.stringify(variant.config));
    expect(new Set(keys).size).toBe(keys.length);
  });
});
