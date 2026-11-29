import { describe, expect, it } from 'vitest';
import { getQuestionTrace, STRUCTURAL_CONFIG } from '../../lab/runs';
import { ROUTES, REDIRECTS, LANDING_PATH } from '../../app/routes';
import { resolveRoute } from '../../app/routeTable';
import { EXAMPLE_QUESTION_ID } from './LiveExample';

describe('landing page', () => {
  it('is served at "/"', () => {
    const resolution = resolveRoute('/', ROUTES, REDIRECTS);
    expect(resolution.kind).toBe('page');
    expect(resolution.kind === 'page' && resolution.route.path).toBe(LANDING_PATH);
  });

  it('live example: the question finds its evidence in the first result', () => {
    const trace = getQuestionTrace(STRUCTURAL_CONFIG, EXAMPLE_QUESTION_ID);
    const [evidence] = trace.question.evidence;
    const [top] = trace.ranking.output.presented;
    expect(trace.evaluation.output.diagnoses.map((d) => d.code)).toEqual(['found']);
    expect(evidence && top).toBeTruthy();
    const { range, sourceId } = top!.chunk.metadata;
    expect(sourceId).toBe(evidence!.sourceId);
    expect(range.start).toBeLessThanOrEqual(evidence!.start);
    expect(range.end).toBeGreaterThanOrEqual(evidence!.end);
  });

  it('live example: the question is written in capitals, so Turkish casing matters', () => {
    const trace = getQuestionTrace(STRUCTURAL_CONFIG, EXAMPLE_QUESTION_ID);
    expect(trace.question.question).toBe(trace.question.question.toLocaleUpperCase('tr'));
    expect(trace.question.question).toMatch(/İ/);
  });
});
