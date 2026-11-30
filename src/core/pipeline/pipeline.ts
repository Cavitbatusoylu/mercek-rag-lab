import type { DiagnosisInput, GeneratedAnswer, RetrieverIndex } from '../components';
import { meanOfDefined } from '../evaluators/metrics';
import { findLoader } from '../loaders/loaders';
import { resolveParams } from '../params';
import type { CoreRegistries } from '../registry';
import type { AnalyzerOptions } from '../text/analyze';
import type { CasingMode } from '../text/normalize';
import type { Chunk, DiagnosisCode, EvalQuestion, ImplementationKind, LoadedDocument, SourceDocument } from '../types';
import type { PipelineConfig } from './config';
import { runDiagnosis } from './diagnosis';
import { buildEvaluationInput, judgeEvidence } from './relevance';
import {
  ANSWER_VERDICTS,
  type AnswerCheck,
  type AnswerVerdict,
  type ComponentRef,
  type CorpusTrace,
  type EvaluationReport,
  type LoadedDocumentSummary,
  type MetricResult,
  type QueryTrace,
  type QuestionTrace,
  type RankingOutput,
} from './trace';

const ref = (component: { id: string; label: string; implementation: ImplementationKind }): ComponentRef => ({
  id: component.id,
  label: component.label,
  implementation: component.implementation,
});

function timed<T>(run: () => T): { value: T; durationMs: number } {
  const start = performance.now();
  const value = run();
  return { value, durationMs: performance.now() - start };
}

export interface PreparedCorpus {
  readonly config: PipelineConfig;
  readonly registries: CoreRegistries;
  readonly chunks: readonly Chunk[];
  readonly index: RetrieverIndex;
  readonly trace: CorpusTrace;
}

/** Loads, chunks and indexes the sources once for a configuration. */
export function prepareCorpus(
  registries: CoreRegistries,
  sources: readonly SourceDocument[],
  config: PipelineConfig,
): PreparedCorpus {
  const loading = timed(() =>
    sources.map((source): LoadedDocumentSummary => {
      const loader = findLoader(registries.loaders, source.type);
      const document = loader.load(source);
      return {
        document,
        loader: ref(loader),
        lines: document.structure.lineStarts.length,
        sections: document.structure.sections.length,
        rows: document.structure.rows.length,
      };
    }),
  );
  const documents: LoadedDocument[] = loading.value.map((summary) => summary.document);

  const chunker = registries.chunkers.require(config.chunker.id);
  const chunking = timed(() => documents.flatMap((document) => chunker.chunk(document, config.chunker.params)));
  const chunksPerSource: Record<string, number> = {};
  for (const chunk of chunking.value) {
    chunksPerSource[chunk.metadata.sourceId] = (chunksPerSource[chunk.metadata.sourceId] ?? 0) + 1;
  }

  const retriever = registries.retrievers.require(config.retriever.id);
  const indexing = timed(() => retriever.index(chunking.value, config.retriever.params));

  return {
    config,
    registries,
    chunks: chunking.value,
    index: indexing.value,
    trace: {
      loading: {
        stage: 'loading',
        component: null,
        params: {},
        input: { sources },
        output: { documents: loading.value },
        durationMs: loading.durationMs,
      },
      chunking: {
        stage: 'chunking',
        component: ref(chunker),
        params: config.chunker.params,
        input: { documents },
        output: { chunks: chunking.value, chunksPerSource },
        durationMs: chunking.durationMs,
      },
      indexing: {
        stage: 'retrieval',
        component: ref(retriever),
        params: config.retriever.params,
        input: { chunks: chunking.value },
        output: { indexedChunks: chunking.value.length, stats: indexing.value.stats ?? null },
        durationMs: indexing.durationMs,
      },
    },
  };
}

/** The text analysis the configured retriever applies (every retriever exposes these settings). */
export function analyzerOptions(config: PipelineConfig): AnalyzerOptions {
  const p = config.retriever.params;
  return {
    casing: (typeof p.casing === 'string' ? p.casing : 'turkish') as CasingMode,
    foldDiacritics: p.foldDiacritics === true,
    stemming: p.stemming === true,
  };
}

/** Retrieval, reranking, the top-k / abstention decision and answer generation for any free-text query. */
export function runQuery(corpus: PreparedCorpus, query: string): QueryTrace {
  const { config, registries } = corpus;
  const analyzer = analyzerOptions(config);
  const retrieval = timed(() => corpus.index.search(query));
  const reranker = registries.rerankers.require(config.reranker.id);
  const reranking = timed(() => reranker.rerank({ result: retrieval.value, analyzer }, config.reranker.params));
  const ranking = timed((): RankingOutput => {
    const top = reranking.value.candidates[0];
    const abstained = !top || top.score < config.minScore;
    return {
      presented: abstained ? [] : reranking.value.candidates.slice(0, config.k),
      abstained,
      topScore: top?.score ?? null,
    };
  });
  const generator = registries.generators.require(config.generator.id);
  const generation = timed(
    (): GeneratedAnswer => generator.generate({ query, presented: ranking.value.presented, analyzer }, config.generator.params),
  );
  return {
    config,
    corpus: corpus.trace,
    query,
    retrieval: {
      stage: 'retrieval',
      component: ref(registries.retrievers.require(config.retriever.id)),
      params: config.retriever.params,
      input: { query },
      output: retrieval.value,
      durationMs: retrieval.durationMs,
    },
    reranking: {
      stage: 'reranking',
      component: ref(reranker),
      params: config.reranker.params,
      input: { result: retrieval.value },
      output: reranking.value,
      durationMs: reranking.durationMs,
    },
    ranking: {
      stage: 'ranking',
      component: null,
      params: { k: config.k, minScore: config.minScore },
      input: { candidates: reranking.value.candidates, k: config.k, minScore: config.minScore },
      output: ranking.value,
      durationMs: ranking.durationMs,
    },
    generation: {
      stage: 'generation',
      component: ref(generator),
      params: config.generator.params,
      input: { query, presented: ranking.value.presented },
      output: generation.value,
      durationMs: generation.durationMs,
    },
  };
}

/** Compares the generated answer with the question's evidence spans (see AnswerVerdict). */
export function checkAnswer(question: EvalQuestion, answer: GeneratedAnswer): AnswerCheck {
  const overlaps = (sentence: GeneratedAnswer['sentences'][number], span: EvalQuestion['evidence'][number]) =>
    sentence.sourceId === span.sourceId && sentence.range.start < span.end && span.start < sentence.range.end;
  const evidenceInAnswer = question.evidence.map((span) => answer.sentences.some((sentence) => overlaps(sentence, span)));
  const sentencesOffEvidence = answer.sentences.filter((sentence) => !question.evidence.some((span) => overlaps(sentence, span))).length;
  let verdict: AnswerVerdict;
  if (!question.answerable) verdict = answer.abstained ? 'correct-abstention' : 'false-answer';
  else if (answer.abstained) verdict = 'wrong-abstention';
  else {
    const quoted = evidenceInAnswer.filter(Boolean).length;
    verdict = quoted === evidenceInAnswer.length ? 'grounded' : quoted > 0 ? 'partial' : 'off-evidence';
  }
  return { verdict, evidenceInAnswer, sentencesOffEvidence };
}

/** Runs one evaluation question end to end: retrieval, ranking, metrics, diagnosis. */
export function runQuestion(corpus: PreparedCorpus, question: EvalQuestion): QuestionTrace {
  const { config, registries, chunks } = corpus;
  const queryTrace = runQuery(corpus, question.question);
  const { abstained } = queryTrace.ranking.output;

  const evaluation = timed(() => {
    const judgements = judgeEvidence(question, chunks, config.minCoverage);
    // Metrics see what the system put forward: the full (reranked) candidate
    // list (MRR looks beyond k; Recall@k and nDCG@k cut at k), or nothing if it abstained.
    const ranking = abstained ? [] : queryTrace.reranking.output.candidates;
    const relevance = buildEvaluationInput(question, chunks, ranking, config.minCoverage);
    const metrics: MetricResult[] = registries.evaluators.list().map((evaluator) => {
      const params = resolveParams(evaluator.params, { k: config.k });
      return { evaluator: ref(evaluator), params, value: evaluator.evaluate(relevance, params) };
    });
    const diagnosisInput: DiagnosisInput = {
      question,
      chunks,
      retrieval: queryTrace.reranking.output,
      k: config.k,
      abstained,
      minScore: config.minScore,
      minCoverage: config.minCoverage,
    };
    const diagnoses = runDiagnosis(registries.diagnosisRules, diagnosisInput);
    const answer = checkAnswer(question, queryTrace.generation.output);
    return { judgements, relevance, metrics, diagnoses, answer };
  });

  return {
    ...queryTrace,
    question,
    evaluation: {
      stage: 'evaluation',
      component: null,
      params: { k: config.k, minCoverage: config.minCoverage },
      input: {
        judgements: evaluation.value.judgements,
        relevance: evaluation.value.relevance,
        minCoverage: config.minCoverage,
      },
      output: { metrics: evaluation.value.metrics, diagnoses: evaluation.value.diagnoses, answer: evaluation.value.answer },
      durationMs: evaluation.durationMs,
    },
  };
}

const ALL_CODES: readonly DiagnosisCode[] = [
  'found',
  'truncated',
  'not-retrieved',
  'ranked-out',
  'wrongly-abstained',
  'correctly-abstained',
  'false-evidence',
];

/** Runs every question and summarises each metric separately. */
export function evaluateAll(corpus: PreparedCorpus, questions: readonly EvalQuestion[]): EvaluationReport {
  const traces = questions.map((question) => runQuestion(corpus, question));
  const metrics = corpus.registries.evaluators.list().map((evaluator, index) => {
    const values = traces.map((trace) => trace.evaluation.output.metrics[index]!.value);
    return {
      evaluator: ref(evaluator),
      params: traces[0]?.evaluation.output.metrics[index]!.params ?? resolveParams(evaluator.params, { k: corpus.config.k }),
      mean: meanOfDefined(values),
      definedFor: values.filter((value) => value !== null).length,
    };
  });
  const diagnosisCounts = Object.fromEntries(ALL_CODES.map((code) => [code, 0])) as Record<DiagnosisCode, number>;
  for (const trace of traces) {
    for (const diagnosis of trace.evaluation.output.diagnoses) diagnosisCounts[diagnosis.code] += 1;
  }
  const answerCounts = Object.fromEntries(ANSWER_VERDICTS.map((verdict) => [verdict, 0])) as Record<AnswerVerdict, number>;
  for (const trace of traces) answerCounts[trace.evaluation.output.answer.verdict] += 1;
  return { config: corpus.config, corpus: corpus.trace, questions: traces, metrics, diagnosisCounts, answerCounts };
}
