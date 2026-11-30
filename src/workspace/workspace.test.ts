import { describe, expect, it } from 'vitest';
import { resolveConfig } from '../core/pipeline/config';
import { idf } from '../core/retrievers/bm25';
import { REGISTRIES } from '../lab/runs';
import {
  analyseNormalisation,
  createDocument,
  detectType,
  LIMITS,
  parseStoredDocuments,
  titleFromText,
  toSource,
  uniqueId,
  type WorkspaceDocument,
} from './documents';
import { analyzerOptions, buildExport, exportMarkdown, getWorkspaceCorpus, queryTermStats, runWorkspaceQuery } from './run';
import { WORKSPACE_MIN_SCORE, workspaceMinScore } from './store';

const NOW = new Date(2026, 10, 30);

function doc(raw: string, title: string, existing: WorkspaceDocument[] = [], type: 'text' | 'markdown' | 'csv' = 'text') {
  const result = createDocument({ raw, type, title }, existing, NOW);
  if (!result.ok) throw new Error(result.reason);
  return result.document;
}

describe('documents', () => {
  it('detects types from file extensions', () => {
    expect(detectType('notlar.TXT')).toBe('text');
    expect(detectType('README.md')).toBe('markdown');
    expect(detectType('a.markdown')).toBe('markdown');
    expect(detectType('tablo.csv')).toBe('csv');
    expect(detectType('rapor.pdf')).toBeNull();
  });

  it('canonicalises text and records what changed', () => {
    const raw = '﻿satır bir\r\nsatır iki\rson';
    const document = doc(raw, 'Deneme');
    expect(document.text).toBe('satır bir\nsatır iki\nson');
    expect(document.normalisation).toEqual({ removedBom: true, lineEndingsFixed: 2, nfcChanged: false });
    expect(analyseNormalisation('ş')).toMatchObject({ nfcChanged: true });
  });

  it('gives every document a unique kebab-case id', () => {
    const first = doc('a', 'Arı Kovanı İçi');
    expect(first.id).toBe('ari-kovani-ici');
    const second = doc('b', 'Arı Kovanı İçi', [first]);
    expect(second.id).toBe('ari-kovani-ici-2');
    expect(uniqueId('!!!', new Set())).toBe('belge');
  });

  it('rejects empty, binary and oversized input', () => {
    expect(createDocument({ raw: '  \n ', type: 'text' }, []).ok).toBe(false);
    expect(createDocument({ raw: 'a\u0000b', type: 'text' }, []).ok).toBe(false);
    const big = 'x'.repeat(LIMITS.maxTotalChars + 1);
    expect(createDocument({ raw: big, type: 'text' }, []).ok).toBe(false);
    const many = Array.from({ length: LIMITS.maxDocuments }, (_, i) => doc('metin', `Belge ${i}`));
    expect(createDocument({ raw: 'bir tane daha', type: 'text' }, many).ok).toBe(false);
  });

  it('drops malformed stored entries instead of trusting them', () => {
    const good = doc('arı', 'İyi');
    const parsed = parseStoredDocuments([good, { ...good }, { id: 'BAD ID', title: 'x' }, null, 'metin', { ...good, id: 'diger', type: 'pdf' }]);
    expect(parsed).toEqual([good]);
    expect(parseStoredDocuments({ not: 'an array' })).toEqual([]);
  });

  it('titles typed text from its first non-empty line', () => {
    expect(titleFromText('\n\n# Kovan notları\nmetin')).toBe('Kovan notları');
    expect(titleFromText('   ')).toBe('Yazılan metin');
    expect(titleFromText('a'.repeat(60))).toBe(`${'a'.repeat(47)}…`);
  });

  it('converts to the source shape the pipeline expects', () => {
    const source = toSource(doc('# Başlık\nmetin', 'Not', [], 'markdown'));
    expect(source).toMatchObject({ id: 'not', type: 'markdown', date: '2026-11-30', tags: [] });
  });
});

describe('workspace run', () => {
  const documents = [
    doc('Varroa akarı arı kolonisini zayıflatır.\n\nOğul verme ilkbaharda olur.', 'Arılar'),
    doc('Bal hasadı yaz sonunda yapılır.\n\nVarroa için ilaçlama hasattan sonra yapılır.', 'Hasat'),
  ];
  const config = resolveConfig(REGISTRIES, { chunker: { id: 'structural' }, minScore: 0 });

  it('reuses the prepared corpus for the same documents and settings', () => {
    expect(getWorkspaceCorpus(REGISTRIES, documents, config)).toBe(getWorkspaceCorpus(REGISTRIES, documents, config));
  });

  it('runs nothing for an empty question', () => {
    expect(runWorkspaceQuery(getWorkspaceCorpus(REGISTRIES, documents, config), '   ')).toBeNull();
  });

  it('computes exact document frequency and idf for every query term', () => {
    const corpus = getWorkspaceCorpus(REGISTRIES, documents, config);
    const trace = runWorkspaceQuery(corpus, 'varroa zürafa')!;
    const stats = queryTermStats(trace);
    const total = corpus.chunks.length;
    const containing = corpus.chunks.filter((chunk) => chunk.text.toLocaleLowerCase('tr').includes('varroa')).length;
    expect(stats).toEqual([
      { term: 'varroa', documentFrequency: containing, idf: idf(total, containing) },
      { term: 'zürafa', documentFrequency: 0, idf: null },
    ]);
  });

  it('reads the analysis options from the retriever settings', () => {
    const stemmed = resolveConfig(REGISTRIES, { retriever: { id: 'bm25', params: { stemming: true } } });
    expect(analyzerOptions(stemmed)).toMatchObject({ stemming: true, casing: 'turkish' });
  });

  it('exports what the run presented, with a prompt only when something was presented', () => {
    const corpus = getWorkspaceCorpus(REGISTRIES, documents, config);
    const trace = runWorkspaceQuery(corpus, 'varroa')!;
    const data = buildExport(documents, trace, NOW);
    expect(data.presented.length).toBe(trace.ranking.output.presented.length);
    expect(data.presented.length).toBeGreaterThan(0);
    expect(data.documents.map((d) => d.chunks).reduce((a, b) => a + b, 0)).toBe(corpus.chunks.length);
    expect(data.prompt).toContain('Soru: varroa');
    const markdown = exportMarkdown(REGISTRIES, data);
    expect(markdown).toContain('## Sunulan parçalar');
    expect(markdown).toContain('İstem (Simülasyon');

    const none = buildExport(documents, runWorkspaceQuery(corpus, 'zürafa')!, NOW);
    expect(none.decision.abstained).toBe(true);
    expect(none.prompt).toBeNull();
    expect(none.answer).toMatchObject({ abstained: true, text: 'Yeterli bilgi yok.', sentences: [] });
  });

  it('exports the cited answer and the reranking, also in Markdown', () => {
    const reranked = resolveConfig(REGISTRIES, { chunker: { id: 'structural' }, minScore: 0, reranker: { id: 'proximity' } });
    const trace = runWorkspaceQuery(getWorkspaceCorpus(REGISTRIES, documents, reranked), 'varroa ilaçlama ne zaman yapılır')!;
    const data = buildExport(documents, trace, NOW);
    expect(data.answer.abstained).toBe(false);
    expect(data.answer.text).toContain('[1]');
    expect(data.answer.sentences[0]).toMatchObject({ citation: 1, source: 'Hasat' });
    expect(data.answer.sentences[0]!.text).toContain('ilaçlama');
    for (const item of data.presented) expect(item.retrieval).not.toBeNull();
    const markdown = exportMarkdown(REGISTRIES, data);
    expect(markdown).toContain('## Cevap');
    expect(markdown).toContain('- Yeniden sıralama: Terim yakınlığı');
    expect(markdown).toContain('- Yanıt üretimi: Alıntılayan yanıt üretici');
  });

  it('counts query terms for retrievers without a term breakdown too', () => {
    const lsa = resolveConfig(REGISTRIES, { chunker: { id: 'structural' }, retriever: { id: 'lsa' }, minScore: 0 });
    const corpus = getWorkspaceCorpus(REGISTRIES, documents, lsa);
    const stats = queryTermStats(runWorkspaceQuery(corpus, 'varroa')!);
    expect(stats[0]!.documentFrequency).toBe(corpus.chunks.filter((chunk) => chunk.text.toLocaleLowerCase('tr').includes('varroa')).length);
  });

  it('starts each retriever with a threshold that fits its score scale', () => {
    expect(workspaceMinScore('bm25')).toBe(WORKSPACE_MIN_SCORE);
    expect(workspaceMinScore('tfidf')).toBeUndefined();
  });
});
