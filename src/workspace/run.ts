import { buildPrompt } from '../core/generators/prompt';
import type { PipelineConfig } from '../core/pipeline/config';
import { describeChunk, formatScore } from '../core/pipeline/format';
import { analyzerOptions, prepareCorpus, runQuery, type PreparedCorpus } from '../core/pipeline/pipeline';
import type { QueryTrace } from '../core/pipeline/trace';
import { idf } from '../core/retrievers/bm25';
import { indexedText } from '../core/retrievers/vectors';
import type { CoreRegistries } from '../core/registry';
import { analyze } from '../core/text/analyze';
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

export { analyzerOptions };

export function runWorkspaceQuery(corpus: PreparedCorpus, query: string): QueryTrace | null {
  return query.trim() ? runQuery(corpus, query) : null;
}

export interface QueryTermStat {
  readonly term: string;
  /** Chunks whose indexed text contains the term after analysis. */
  readonly documentFrequency: number;
  /** idf of the term with the BM25 formula; null when no chunk contains it. */
  readonly idf: number | null;
}

const termSets = new WeakMap<readonly unknown[], { key: string; sets: Set<string>[] }>();

/**
 * Per query term: in how many chunks it occurs and its idf. Counted from
 * the chunks themselves with the retriever's analysis, so it is exact for
 * every retriever (dense ones included).
 */
export function queryTermStats(trace: QueryTrace): QueryTermStat[] {
  const terms = trace.retrieval.output.queryTerms ?? [];
  const chunks = trace.corpus.chunking.output.chunks;
  const options = analyzerOptions(trace.config);
  const key = JSON.stringify(options);
  let cached = termSets.get(chunks);
  if (!cached || cached.key !== key) {
    cached = { key, sets: chunks.map((chunk) => new Set(analyze(indexedText(chunk), options).map((t) => t.term))) };
    termSets.set(chunks, cached);
  }
  const { sets } = cached;
  return terms.map((term) => {
    const df = sets.filter((set) => set.has(term)).length;
    return { term, documentFrequency: df, idf: df === 0 ? null : idf(chunks.length, df) };
  });
}

/** The prompt a language-model generator would receive. Built from the presented chunks; never sent anywhere. */
export const buildWorkspacePrompt = (question: string, chunks: readonly ScoredChunk[]): string => buildPrompt(question, chunks);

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
  readonly answer: {
    abstained: boolean;
    text: string;
    generator: string;
    sentences: readonly { citation: number; source: string; text: string; range: { start: number; end: number }; support: number }[];
  };
  readonly presented: readonly {
    rank: number;
    score: number;
    /** Score and rank before reranking, when a reranker changed them. */
    retrieval: { score: number; rank: number } | null;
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
    answer: {
      abstained: trace.generation.output.abstained,
      text: trace.generation.output.text,
      generator: trace.generation.component?.label ?? trace.config.generator.id,
      sentences: trace.generation.output.sentences.map((sentence) => ({
        citation: sentence.citation,
        source: sentence.sourceTitle,
        text: sentence.text,
        range: { start: sentence.range.start, end: sentence.range.end },
        support: sentence.score,
      })),
    },
    presented: presented.map((candidate) => ({
      rank: candidate.rank,
      score: candidate.score,
      retrieval: candidate.rerank ? { score: candidate.rerank.retrievalScore, rank: candidate.rerank.retrievalRank } : null,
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
    `- Yeniden sıralama: ${config.reranker.label}${config.reranker.params.length ? ` (${config.reranker.params.map((p) => `${p.label}: ${p.value}`).join(', ')})` : ''}`,
    `- Yanıt üretimi: ${config.generator.label} (${config.generator.params.map((p) => `${p.label}: ${p.value}`).join(', ')})`,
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
    '## Cevap',
    '',
    data.answer.text,
    '',
  ];
  if (data.answer.sentences.length > 0) {
    lines.push('| Kaynak no | Belge | Cümle | Destek |', '| ---: | --- | --- | ---: |');
    for (const sentence of data.answer.sentences) {
      lines.push(`| ${sentence.citation} | ${cell(sentence.source)} | ${cell(sentence.text)} | ${formatScore(sentence.support)} |`);
    }
    lines.push('');
  }
  if (data.presented.length > 0) {
    lines.push('## Sunulan parçalar', '');
    for (const item of data.presented) {
      lines.push(`### ${item.rank}. ${item.location} (skor ${formatScore(item.score)})`, '', ...item.text.split('\n').map((line) => `> ${line}`), '');
    }
  }
  if (data.prompt) lines.push('## İstem (Simülasyon: hiçbir yere gönderilmedi)', '', '```text', data.prompt, '```', '');
  return lines.join('\n');
}
