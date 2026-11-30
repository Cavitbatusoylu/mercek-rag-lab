import { describe, expect, it } from 'vitest';
import { SOURCES } from '../data/sources';
import { createDefaultRegistries } from './defaults';
import { findLoader } from './loaders/loaders';
import { resolveParams } from './params';

const registries = createDefaultRegistries();

describe('default registries', () => {
  it('register the built-in components in display order, defaults first', () => {
    expect(registries.loaders.list().map((c) => c.id)).toEqual(['text', 'markdown', 'csv']);
    expect(registries.chunkers.list().map((c) => c.id)).toEqual(['fixed-size', 'structural']);
    expect(registries.tokenizers.list().map((c) => c.id)).toEqual(['word', 'character', 'bpe']);
    expect(registries.retrievers.list().map((c) => c.id)).toEqual(['bm25', 'tfidf', 'lsa', 'hybrid']);
    expect(registries.rerankers.list().map((c) => c.id)).toEqual(['none', 'proximity']);
    expect(registries.generators.list().map((c) => c.id)).toEqual(['extractive']);
    expect(registries.evaluators.list().map((c) => c.id)).toEqual(['recall-at-k', 'mrr', 'ndcg-at-k']);
  });

  it('label educational stand-ins as simulations and everything else as real algorithms', () => {
    const simulations = [
      ...registries.tokenizers.list(),
      registries.rerankers.require('proximity'),
      registries.generators.require('extractive'),
    ];
    for (const component of simulations) expect(component.implementation, component.id).toBe('simulation');
    const others = [
      ...registries.loaders.list(),
      ...registries.chunkers.list(),
      ...registries.retrievers.list(),
      registries.rerankers.require('none'),
      ...registries.evaluators.list(),
    ];
    for (const component of others) expect(component.implementation, component.id).toBe('real');
  });

  it('give every bounded-score retriever a threshold scale whose default lies inside it', () => {
    for (const retriever of registries.retrievers.list()) {
      if (!retriever.scoreScale) continue;
      const { max, step, defaultMinScore } = retriever.scoreScale;
      expect(step, retriever.id).toBeGreaterThan(0);
      expect(defaultMinScore, retriever.id).toBeGreaterThan(0);
      expect(defaultMinScore, retriever.id).toBeLessThanOrEqual(max);
    }
    expect(registries.retrievers.require('bm25').scoreScale).toBeUndefined();
  });

  it('give every component a Turkish label, a description and valid parameter defaults', () => {
    const all = [
      ...registries.loaders.list(),
      ...registries.chunkers.list(),
      ...registries.tokenizers.list(),
      ...registries.retrievers.list(),
      ...registries.rerankers.list(),
      ...registries.generators.list(),
      ...registries.evaluators.list(),
    ];
    for (const component of all) {
      expect(component.label.trim(), component.id).not.toBe('');
      expect(component.description.length, component.id).toBeGreaterThan(40);
      for (const spec of component.params) {
        if (spec.kind === 'number') {
          expect(spec.default, `${component.id}.${spec.key}`).toBeGreaterThanOrEqual(spec.min);
          expect(spec.default, `${component.id}.${spec.key}`).toBeLessThanOrEqual(spec.max);
        }
        if (spec.kind === 'select') expect(spec.options.map((o) => o.value)).toContain(spec.default);
      }
      expect(resolveParams(component.params)).toBeTypeOf('object');
    }
  });

  it('every chunker works on every bundled source with its defaults', () => {
    for (const source of SOURCES) {
      const document = findLoader(registries.loaders, source.type).load(source);
      for (const chunker of registries.chunkers.list()) {
        expect(chunker.chunk(document, {}).length, `${chunker.id} on ${source.id}`).toBeGreaterThan(0);
      }
    }
  });
});
