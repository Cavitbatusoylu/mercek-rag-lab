import type { PipelineConfig } from '../core/pipeline/config';
import { describeChunk, formatScore } from '../core/pipeline/format';
import { prepareCorpus, runQuery, type PreparedCorpus } from '../core/pipeline/pipeline';
import type { QueryTrace } from '../core/pipeline/trace';
import { idf } from '../core/retrievers/bm25';
import type { CoreRegistries } from '../core/registry';
import type { AnalyzerOptions } from '../core/text/analyze';
import type { CasingMode } from '../core/text/normalize';
import type { ScoredChunk } from '../core/types';
import { configKey } from '../lab/configCodec';
import { describeConfig } from '../lab/describe';
import { toSource, TYPE_LABEL, type WorkspaceDocument } from './documents';

/**
 * Runs the visitor's documents through the same pipeline as the rest of
 * the lab. The corpus is prepared once per (documents, settings) pair and
 * every question reuses it.
 */

let lastCorpus: { documents: readonly WorkspaceDocument[]; key: string; corpus: PreparedCorpus } | null = null;

export function getWorkspaceCorpus(
  registries: CoreRegistries,
  documents: readonly WorkspaceDocument[],
  config: PipelineConfig,
): PreparedCorpus {
  const key = configKey(config);
  if (lastCorpus && lastCorpus.documents === documents && lastCorpus.key === key) return lastCorpus.corpus;
  const corpus = prepareCorpus(registries, documents.map(toSource), config);
  lastCorpus = { documents, key, corpus };
  return corpus;
}

/** The analysis the retriever applies, read from its resolved parameters. */
export function analyzerOptions(config: PipelineConfig): AnalyzerOptions {
  const p = config.retriever.params;
  return {
    casing: (typeof p.casing === 'string' ? p.casing : 'turkish') as CasingMode,
    foldDiacritics: p.foldDiacritics === true,
    stemming: p.stemming === true,
  };
}

export function runWorkspaceQuery(corpus: PreparedCorpus, query: string): QueryTrace | null {
  return query.trim() ? runQuery(corpus, query) : null;
}

export interface QueryTermStat {
  readonly term: string;
  /** Chunks that contain the term. Every such chunk scores above 0, so it is a candidate. */
  readonly documentFrequency: number;
  /** BM25 idf of the term; null when no chunk contains it. */
  readonly idf: number | null;
}

/**
 * Per query term: in how many chunks it occurs and its idf. Exact, because
 * a chunk that contains any query term always has a positive BM25 score and
 * therefore appears in the candidate list with its term breakdown.
 */
export function queryTermStats(trace: QueryTrace): QueryTermStat[] {
  const terms = trace.retrieval.output.queryTerms ?? [];
  const total = trace.corpus.indexing.output.indexedChunks;
  return terms.map((term) => {
    const df = trace.retrieval.output.candidates.filter((candidate) => candidate.breakdown?.some((part) => part.term === term)).length;
    return { term, documentFrequency: df, idf: df === 0 ? null : idf(total, df) };
  });
}

/** The prompt a generator would receive. Built from the presented chunks; never sent anywhere. */
export function buildWorkspacePrompt(question: string, chunks: readonly ScoredChunk[]): string {
  const context = chunks
    .map((candidate, index) => `[${index + 1}] ${describeChunk(candidate.chunk)}\n${candidate.chunk.text}`)
    .join('\n\n');
  return [
    'Aşağıdaki kaynak parçalarını kullanarak soruyu cevapla. Cevap parçalarda yoksa “yeterli bilgi yok” de. Kullandığın parçanın numarasını belirt.',
    '',
    context,
    '',
    `Soru: ${question}`,
  ].join('\n');
}

export interface WorkspaceExport {
  readonly tool: 'Mercek RAG Lab';
  readonly kind: 'workspace-run';
  readonly createdAt: string;
  readonly query: string;
  readonly config: PipelineConfig;
  readonly documents: readonly { id: string; title: string; type: string; fileName: string; characters: number; chunks: number }[];
  readonly index: { chunks: number; vocabularySize: number | null; averageTerms: number | null };
  readonly queryTerms: readonly QueryTermStat[];
  readonly decision: { abstained: boolean; topScore: number | null; minScore: number; k: number };
  readonly presented: readonly {
    rank: number;
    score: number;
    chunkId: string;
    source: string;
    location: string;
    range: { start: number; end: number };
    text: string;
    terms: readonly { term: string; tf: number; idf: number; contribution: number }[];
  }[];
  readonly prompt: string | null;
}

export function buildExport(documents: readonly WorkspaceDocument[], trace: QueryTrace, now: Date = new Date()): WorkspaceExport {
  const { presented, abstained, topScore } = trace.ranking.output;
  const stats = trace.corpus.indexing.output.stats;
  return {
    tool: 'Mercek RAG Lab',
    kind: 'workspace-run',
    createdAt: now.toISOString(),
    query: trace.query,
    config: trace.config,
    documents: documents.map((document) => ({
      id: document.id,
      title: document.title,
      type: document.type,
      fileName: document.fileName,
      characters: document.text.length,
      chunks: trace.corpus.chunking.output.chunksPerSource[document.id] ?? 0,
    })),
    index: {
      chunks: trace.corpus.indexing.output.indexedChunks,
      vocabularySize: stats?.vocabularySize ?? null,
      averageTerms: stats?.averageTerms ?? null,
    },
    queryTerms: queryTermStats(trace),
    decision: { abstained, topScore, minScore: trace.config.minScore, k: trace.config.k },
    presented: presented.map((candidate) => ({
      rank: candidate.rank,
      score: candidate.score,
      chunkId: candidate.chunk.id,
      source: candidate.chunk.metadata.sourceTitle,
      location: describeChunk(candidate.chunk),
      range: { start: candidate.chunk.metadata.range.start, end: candidate.chunk.metadata.range.end },
      text: candidate.chunk.text,
      terms: candidate.breakdown ?? [],
    })),
    prompt: presented.length > 0 ? buildWorkspacePrompt(trace.query, presented) : null,
  };
}

const cell = (value: string) => value.replace(/\|/g, '\\|').replace(/\n/g, ' ');

export function exportMarkdown(registries: CoreRegistries, data: WorkspaceExport): string {
  const config = describeConfig(registries, data.config);
  const lines = [
    '# Mercek RAG Lab: proje çalıştırması',
    '',
    `- Soru: ${data.query}`,
    `- Oluşturulma: ${data.createdAt}`,
    `- Parçalama: ${config.chunker.label} (${config.chunker.params.map((p) => `${p.label}: ${p.value}`).join(', ')})`,
    `- Getirim: ${config.retriever.label} (${config.retriever.params.map((p) => `${p.label}: ${p.value}`).join(', ')})`,
    `- Sunum: ${config.settings.map((p) => `${p.label}: ${p.value}`).join(', ')}`,
    '',
    '## Belgeler',
    '',
    '| Belge | Tür | Karakter | Parça |',
    '| --- | --- | ---: | ---: |',
    ...data.documents.map((d) => `| ${cell(d.title)} | ${TYPE_LABEL[d.type as keyof typeof TYPE_LABEL] ?? d.type} | ${d.characters} | ${d.chunks} |`),
    '',
    '## Sorgu terimleri',
    '',
    '| Terim | Geçtiği parça | idf |',
    '| --- | ---: | ---: |',
    ...data.queryTerms.map((t) => `| ${cell(t.term)} | ${t.documentFrequency} | ${t.idf === null ? '—' : formatScore(t.idf)} |`),
    '',
    '## Karar',
    '',
    data.decision.abstained
      ? `Yeterli bilgi yok: en iyi skor ${data.decision.topScore === null ? 'yok' : formatScore(data.decision.topScore)}, eşik ${formatScore(data.decision.minScore)}.`
      : `${data.presented.length} parça sunuldu (k = ${data.decision.k}, eşik ${formatScore(data.decision.minScore)}).`,
    '',
  ];
  if (data.presented.length > 0) {
    lines.push('## Sunulan parçalar', '');
    for (const item of data.presented) {
      lines.push(`### ${item.rank}. ${item.location} (skor ${formatScore(item.score)})`, '', ...item.text.split('\n').map((line) => `> ${line}`), '');
    }
  }
  if (data.prompt) lines.push('## İstem (Simülasyon: hiçbir yere gönderilmedi)', '', '```text', data.prompt, '```', '');
  return lines.join('\n');
}
