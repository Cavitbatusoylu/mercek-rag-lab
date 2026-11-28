import { describe, expect, it } from 'vitest';
import type { DiagnosisInput, DiagnosisRule } from '../components';
import { createCoreRegistries } from '../registry';
import type { Chunk, ScoredChunk } from '../types';
import { DIAGNOSIS_RULES, runDiagnosis } from './diagnosis';
import { testChunk, testQuestion } from '../testing/fixtures';

function rules() {
  const registries = createCoreRegistries();
  for (const rule of DIAGNOSIS_RULES) registries.diagnosisRules.register(rule);
  return registries.diagnosisRules;
}

/** Candidates in the given order, with descending scores starting at `top`. */
function candidates(chunks: Chunk[], top = 10): ScoredChunk[] {
  return chunks.map((chunk, i) => ({ chunk, score: top - i, rank: i + 1 }));
}

function input(overrides: Partial<DiagnosisInput> & Pick<DiagnosisInput, 'question' | 'chunks'>): DiagnosisInput {
  return {
    retrieval: { query: 'soru', candidates: [] },
    k: 3,
    abstained: false,
    minScore: 1,
    minCoverage: 0.8,
    ...overrides,
  };
}

// Evidence at [100, 200) of source "s".
const question = testQuestion([[100, 200]]);
const covering = testChunk('cover', 90, 210);
const others = ['o1', 'o2', 'o3', 'o4'].map((id, i) => testChunk(id, 300 + i * 100, 390 + i * 100));
const codes = (diagnoses: ReturnType<typeof runDiagnosis>) => diagnoses.map((d) => d.code);

describe('answerable question: exactly one outcome per evidence span', () => {
  it('truncated: no chunk covers enough of the span', () => {
    const split = [testChunk('left', 0, 150), testChunk('right', 150, 300)];
    const [diagnosis] = runDiagnosis(rules(), input({ question, chunks: split, retrieval: { query: 'q', candidates: candidates(split) } }));
    expect(diagnosis).toMatchObject({ code: 'truncated', stage: 'chunking', evidenceIndex: 0 });
    expect(diagnosis!.facts.bestCoverage).toBe(0.5);
    expect(diagnosis!.summary).toContain('%50');
    expect(diagnosis!.summary).toContain('%80');
  });

  it('not-retrieved: a covering chunk exists but is not a candidate', () => {
    const chunks = [covering, ...others];
    const result = runDiagnosis(rules(), input({ question, chunks, retrieval: { query: 'q', candidates: candidates(others) } }));
    expect(result).toEqual([expect.objectContaining({ code: 'not-retrieved', stage: 'retrieval' })]);
  });

  it('ranked-out: the covering chunk is a candidate below k', () => {
    const chunks = [covering, ...others];
    const ranked = candidates([...others, covering]); // covering at rank 5, k = 3
    const [diagnosis] = runDiagnosis(rules(), input({ question, chunks, retrieval: { query: 'q', candidates: ranked } }));
    expect(diagnosis).toMatchObject({ code: 'ranked-out', stage: 'ranking', facts: { rank: 5, k: 3 } });
    expect(diagnosis!.summary).toContain('5. sırada');
  });

  it('found: the covering chunk is in the top k', () => {
    const chunks = [covering, ...others];
    const ranked = candidates([others[0]!, covering, ...others.slice(1)]);
    const [diagnosis] = runDiagnosis(rules(), input({ question, chunks, retrieval: { query: 'q', candidates: ranked } }));
    expect(diagnosis).toMatchObject({ code: 'found', stage: 'evaluation', facts: { rank: 2 } });
  });

  it('wrongly-abstained: the covering chunk is a candidate but the system abstained', () => {
    const chunks = [covering, ...others];
    const ranked = candidates([covering, ...others], 0.5);
    const [diagnosis] = runDiagnosis(
      rules(),
      input({ question, chunks, retrieval: { query: 'q', candidates: ranked }, abstained: true, minScore: 1 }),
    );
    expect(diagnosis).toMatchObject({ code: 'wrongly-abstained', stage: 'ranking', facts: { rank: 1 } });
    expect(diagnosis!.summary).toContain('0,50'); // Turkish decimal comma
  });

  it('reports the earliest cause: truncation wins even if the system abstained', () => {
    const split = [testChunk('left', 0, 150), testChunk('right', 150, 300)];
    expect(codes(runDiagnosis(rules(), input({ question, chunks: split, abstained: true })))).toEqual(['truncated']);
  });

  it('diagnoses each evidence span separately', () => {
    const twoSpans = testQuestion([[100, 200], [1000, 1100]]);
    const far = testChunk('far', 990, 1110);
    const chunks = [covering, far, ...others];
    const ranked = candidates([covering, ...others]); // "far" never retrieved
    const result = runDiagnosis(rules(), input({ question: twoSpans, chunks, retrieval: { query: 'q', candidates: ranked } }));
    expect(result.map((d) => [d.evidenceIndex, d.code])).toEqual([
      [0, 'found'],
      [1, 'not-retrieved'],
    ]);
  });
});

describe('unanswerable question', () => {
  const unanswerable = testQuestion([]);
  const chunks = [covering, ...others];

  it('correctly-abstained when the system says "yeterli bilgi yok"', () => {
    const result = runDiagnosis(rules(), input({ question: unanswerable, chunks, abstained: true }));
    expect(result).toEqual([expect.objectContaining({ code: 'correctly-abstained', evidenceIndex: null })]);
    expect(result[0]!.summary).toContain('hiç aday yok');
  });

  it('false-evidence when the system still presents chunks', () => {
    const ranked = candidates(chunks);
    const [diagnosis] = runDiagnosis(rules(), input({ question: unanswerable, chunks, retrieval: { query: 'q', candidates: ranked } }));
    expect(diagnosis).toMatchObject({ code: 'false-evidence', facts: { presented: 3 } });
    expect(diagnosis!.summary).toContain('3 parçayı');
  });
});

describe('runDiagnosis', () => {
  it('keeps the first registered rule when rules overlap', () => {
    const registries = createCoreRegistries();
    const eager: DiagnosisRule = {
      id: 'eager',
      label: 'Her şeyi bulundu sayan kural',
      description: 'Test için.',
      implementation: 'real',
      params: [],
      diagnose: () => [{ ruleId: 'eager', code: 'found', stage: 'evaluation', evidenceIndex: 0, summary: 'x', facts: {} }],
    };
    registries.diagnosisRules.register(eager);
    for (const rule of DIAGNOSIS_RULES) registries.diagnosisRules.register(rule);
    const split = [testChunk('left', 0, 150), testChunk('right', 150, 300)];
    const result = runDiagnosis(registries.diagnosisRules, input({ question, chunks: split }));
    expect(result.map((d) => d.ruleId)).toEqual(['eager']);
  });
});
