import type { DiagnosisInput, RetrieverIndex } from '../components';
import { meanOfDefined } from '../evaluators/metrics';
import { findLoader } from '../loaders/loaders';
import { resolveParams } from '../params';
import type { CoreRegistries } from '../registry';
import type { Chunk, DiagnosisCode, EvalQuestion, ImplementationKind, LoadedDocument, SourceDocument } from '../types';
import type { PipelineConfig } from './config';
import { runDiagnosis } from './diagnosis';
import { buildEvaluationInput, judgeEvidence } from './relevance';
import type {
  ComponentRef,
  CorpusTrace,
  EvaluationReport,
  LoadedDocumentSummary,
  MetricResult,
  QueryTrace,
  QuestionTrace,
  RankingOutput,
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

/** Retrieval and the top-k / abstention decision for any free-text query. */
export function runQuery(corpus: PreparedCorpus, query: string): QueryTrace {
  const { config, registries } = corpus;
  const retrieval = timed(() => corpus.index.search(query));
  const ranking = timed((): RankingOutput => {
    const top = retrieval.value.candidates[0];
    const abstained = !top || top.score < config.minScore;
    return {
      presented: abstained ? [] : retrieval.value.candidates.slice(0, config.k),
      abstained,
      topScore: top?.score ?? null,
    };
  });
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
    ranking: {
      stage: 'ranking',
      component: null,
      params: { k: config.k, minScore: config.minScore },
      input: { candidates: retrieval.value.candidates, k: config.k, minScore: config.minScore },
      output: ranking.value,
      durationMs: ranking.durationMs,
    },
  };
}

/** Runs one evaluation question end to end: retrieval, ranking, metrics, diagnosis. */
export function runQuestion(corpus: PreparedCorpus, question: EvalQuestion): QuestionTrace {
  const { config, registries, chunks } = corpus;
  const queryTrace = runQuery(corpus, question.question);
  const { abstained } = queryTrace.ranking.output;

  const evaluation = timed(() => {
    const judgements = judgeEvidence(question, chunks, config.minCoverage);
    // Metrics see what the system put forward: the full candidate list (MRR
    // looks beyond k; Recall@k and nDCG@k cut at k), or nothing if it abstained.
    const ranking = abstained ? [] : queryTrace.retrieval.output.candidates;
    const relevance = buildEvaluationInput(question, chunks, ranking, config.minCoverage);
    const metrics: MetricResult[] = registries.evaluators.list().map((evaluator) => {
      const params = resolveParams(evaluator.params, { k: config.k });
      return { evaluator: ref(evaluator), params, value: evaluator.evaluate(relevance, params) };
    });
    const diagnosisInput: DiagnosisInput = {
      question,
      chunks,
      retrieval: queryTrace.retrieval.output,
      k: config.k,
      abstained,
      minScore: config.minScore,
      minCoverage: config.minCoverage,
    };
    const diagnoses = runDiagnosis(registries.diagnosisRules, diagnosisInput);
    return { judgements, relevance, metrics, diagnoses };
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
      output: { metrics: evaluation.value.metrics, diagnoses: evaluation.value.diagnoses },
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
  return { config: corpus.config, corpus: corpus.trace, questions: traces, metrics, diagnosisCounts };
}
