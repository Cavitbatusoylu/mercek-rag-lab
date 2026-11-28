import type { DiagnosisInput, DiagnosisRule } from '../components';
import type { Registry } from '../registry';
import type { Diagnosis, ScoredChunk } from '../types';
import { describeChunk, formatPercentPair, formatScorePair } from './format';
import { judgeEvidence, type EvidenceJudgement } from './relevance';

/**
 * Rule-based diagnosis (no language model). For an answerable question each
 * evidence span gets exactly one outcome, checked in pipeline order so the
 * earliest cause is reported:
 *
 *   no chunk covers the span ............................ truncated          (chunking)
 *   covering chunks exist, none is a candidate .......... not-retrieved      (retrieval)
 *   best covering candidate, system abstained ........... wrongly-abstained  (ranking)
 *   best covering candidate ranked below k .............. ranked-out         (ranking)
 *   best covering candidate within the top k ............ found              (evaluation)
 *
 * An unanswerable question gets correctly-abstained or false-evidence.
 * The built-in rules are mutually exclusive by construction; if a custom
 * rule overlaps, the rule registered first wins (see runDiagnosis).
 */

const ordinal = (n: number) => `${n}.`;

interface SpanContext {
  readonly judgement: EvidenceJudgement;
  /** Best-ranked candidate among the covering chunks, if any. */
  readonly bestCandidate: ScoredChunk | null;
}

function spanContexts(input: DiagnosisInput): SpanContext[] {
  const candidateById = new Map(input.retrieval.candidates.map((c) => [c.chunk.id, c]));
  return judgeEvidence(input.question, input.chunks, input.minCoverage).map((judgement) => {
    let bestCandidate: ScoredChunk | null = null;
    for (const chunk of judgement.coveringChunks) {
      const candidate = candidateById.get(chunk.id);
      if (candidate && (!bestCandidate || candidate.rank < bestCandidate.rank)) bestCandidate = candidate;
    }
    return { judgement, bestCandidate };
  });
}

const topScore = (input: DiagnosisInput) => input.retrieval.candidates[0]?.score ?? null;

function spanRule(
  id: string,
  label: string,
  description: string,
  decide: (context: SpanContext, input: DiagnosisInput) => Omit<Diagnosis, 'ruleId' | 'evidenceIndex'> | null,
): DiagnosisRule {
  return {
    id,
    label,
    description,
    implementation: 'real',
    params: [],
    diagnose(input) {
      if (!input.question.answerable) return [];
      return spanContexts(input).flatMap((context) => {
        const outcome = decide(context, input);
        return outcome ? [{ ...outcome, ruleId: id, evidenceIndex: context.judgement.evidenceIndex }] : [];
      });
    },
  };
}

export const truncatedRule = spanRule(
  'truncated',
  'Kesilmiş kanıt',
  'Kanıt aralığını yeterince kapsayan hiçbir parça yoksa, sorun parçalama aşamasındadır: kanıt parçalar arasında bölünmüştür.',
  ({ judgement }, input) => {
    if (judgement.coveringChunks.length > 0) return null;
    const n = judgement.evidenceIndex + 1;
    const best = judgement.bestChunk;
    const [coverageText, thresholdText] = formatPercentPair(judgement.bestCoverage, input.minCoverage);
    const summary = best
      ? `${n}. kanıtı yeterince kapsayan parça yok. En iyi parça (${describeChunk(best)}) kanıtın ${coverageText} kadarını içeriyor; eşik ${thresholdText}. Parçalama kanıtı bölmüş.`
      : `${n}. kanıt hiçbir parçada yer almıyor.`;
    return {
      code: 'truncated',
      stage: 'chunking',
      summary,
      facts: { bestCoverage: judgement.bestCoverage, minCoverage: input.minCoverage, bestChunkId: best?.id ?? null },
    };
  },
);

export const notRetrievedRule = spanRule(
  'not-retrieved',
  'Getirilmemiş parça',
  'Kanıtı kapsayan parça vardır ama getirim onu aday listesine hiç almamıştır. Sözcük tabanlı aramada bu, sorgu ile parçanın ortak terimi olmadığı anlamına gelir.',
  ({ judgement, bestCandidate }, input) => {
    if (judgement.coveringChunks.length === 0 || bestCandidate) return null;
    const chunk = judgement.coveringChunks[0]!;
    return {
      code: 'not-retrieved',
      stage: 'retrieval',
      summary: `${judgement.evidenceIndex + 1}. kanıtı kapsayan parça (${describeChunk(chunk)}) var, ama getirim onu aday listesine almadı.`,
      facts: {
        coveringChunkId: chunk.id,
        candidateCount: input.retrieval.candidates.length,
        queryTerms: input.retrieval.queryTerms?.join(' ') ?? null,
      },
    };
  },
);

export const wronglyAbstainedRule = spanRule(
  'wrongly-abstained',
  'Gereksiz “yeterli bilgi yok”',
  'Kanıtı kapsayan parça aday listesindedir, ama en iyi skor eşiğin altında kaldığı için sistem hiç parça sunmamıştır.',
  ({ judgement, bestCandidate }, input) => {
    if (!bestCandidate || !input.abstained) return null;
    const best = topScore(input);
    const [scoreText, thresholdText] = formatScorePair(best ?? 0, input.minScore);
    return {
      code: 'wrongly-abstained',
      stage: 'ranking',
      summary: `${judgement.evidenceIndex + 1}. kanıtı kapsayan parça aday listesinde ${ordinal(bestCandidate.rank)} sıradaydı, ama en iyi skor (${scoreText}) eşiğin (${thresholdText}) altında kaldığı için sistem “yeterli bilgi yok” dedi.`,
      facts: { rank: bestCandidate.rank, score: bestCandidate.score, topScore: best, minScore: input.minScore },
    };
  },
);

export const rankedOutRule = spanRule(
  'ranked-out',
  'Sıralamada düşmüş',
  'Kanıtı kapsayan parça aday listesindedir ama ilk k sonucun dışında kalmıştır; kullanıcıya gösterilmez.',
  ({ judgement, bestCandidate }, input) => {
    if (!bestCandidate || input.abstained || bestCandidate.rank <= input.k) return null;
    return {
      code: 'ranked-out',
      stage: 'ranking',
      summary: `${judgement.evidenceIndex + 1}. kanıtı kapsayan parça aday listesinde ${ordinal(bestCandidate.rank)} sırada; ilk ${input.k} sonucun dışında kaldı.`,
      facts: {
        rank: bestCandidate.rank,
        k: input.k,
        score: bestCandidate.score,
        scoreAtK: input.retrieval.candidates[input.k - 1]?.score ?? null,
      },
    };
  },
);

export const foundRule = spanRule(
  'found',
  'Bulundu',
  'Kanıtı kapsayan parça ilk k sonuç içindedir.',
  ({ judgement, bestCandidate }, input) => {
    if (!bestCandidate || input.abstained || bestCandidate.rank > input.k) return null;
    return {
      code: 'found',
      stage: 'evaluation',
      summary: `${judgement.evidenceIndex + 1}. kanıtı kapsayan parça ${ordinal(bestCandidate.rank)} sırada, ilk ${input.k} sonuç içinde.`,
      facts: { rank: bestCandidate.rank, k: input.k, score: bestCandidate.score },
    };
  },
);

export const unanswerableRule: DiagnosisRule = {
  id: 'unanswerable',
  label: 'Cevabı kaynaklarda olmayan soru',
  description:
    'Cevabı kaynaklarda olmayan bir soruda doğru davranış “yeterli bilgi yok” demektir. Sistem yine de parça sunduysa, bu parçalar yanlış kanıttır.',
  implementation: 'real',
  params: [],
  diagnose(input) {
    if (input.question.answerable) return [];
    const best = topScore(input);
    const [bestText, thresholdText] = formatScorePair(best ?? 0, input.minScore);
    const scoreText = best === null ? 'hiç aday yok' : `en iyi skor ${bestText}, eşik ${thresholdText}`;
    if (input.abstained) {
      return [
        {
          ruleId: 'unanswerable',
          code: 'correctly-abstained',
          stage: 'ranking',
          evidenceIndex: null,
          summary: `Cevap kaynaklarda yok ve sistem doğru biçimde “yeterli bilgi yok” dedi (${scoreText}).`,
          facts: { topScore: best, minScore: input.minScore },
        },
      ];
    }
    const presented = Math.min(input.k, input.retrieval.candidates.length);
    return [
      {
        ruleId: 'unanswerable',
        code: 'false-evidence',
        stage: 'ranking',
        evidenceIndex: null,
        summary: `Cevap kaynaklarda yok, ama sistem ${presented} parçayı kanıt olarak sundu (${scoreText}).`,
        facts: { topScore: best, minScore: input.minScore, presented },
      },
    ];
  },
};

/** Built-in rules, in the order they should be registered. */
export const DIAGNOSIS_RULES: readonly DiagnosisRule[] = [
  truncatedRule,
  notRetrievedRule,
  wronglyAbstainedRule,
  rankedOutRule,
  foundRule,
  unanswerableRule,
];

/**
 * Runs every registered rule and keeps one diagnosis per evidence span (or
 * one for the whole question): the one from the rule registered first.
 * Results are ordered by evidence index, question-level outcome last.
 */
export function runDiagnosis(rules: Registry<DiagnosisRule>, input: DiagnosisInput): Diagnosis[] {
  const byKey = new Map<string, Diagnosis>();
  for (const rule of rules.list()) {
    for (const diagnosis of rule.diagnose(input, {})) {
      const key = diagnosis.evidenceIndex === null ? 'question' : `evidence-${diagnosis.evidenceIndex}`;
      if (!byKey.has(key)) byKey.set(key, diagnosis);
    }
  }
  return [...byKey.values()].sort(
    (a, b) => (a.evidenceIndex ?? Number.MAX_SAFE_INTEGER) - (b.evidenceIndex ?? Number.MAX_SAFE_INTEGER),
  );
}
