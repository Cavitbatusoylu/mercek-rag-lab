import { describe, expect, it } from 'vitest';
import { createCoreRegistries, Registry } from './registry';

interface Item {
  readonly id: string;
  readonly label: string;
}

describe('Registry', () => {
  it('stores items and lists them in registration order', () => {
    const registry = new Registry<Item>('thing')
      .register({ id: 'b', label: 'B' })
      .register({ id: 'a', label: 'A' });
    expect(registry.list().map((item) => item.id)).toEqual(['b', 'a']);
    expect(registry.size).toBe(2);
    expect(registry.has('a')).toBe(true);
    expect(registry.get('a')?.label).toBe('A');
    expect(registry.get('missing')).toBeUndefined();
  });

  it('rejects duplicate and empty ids', () => {
    const registry = new Registry<Item>('thing').register({ id: 'a', label: 'A' });
    expect(() => registry.register({ id: 'a', label: 'again' })).toThrow(/already registered/);
    expect(() => registry.register({ id: '  ', label: 'blank' })).toThrow(/empty id/);
  });

  it('require() names the known ids when an id is unknown', () => {
    const registry = new Registry<Item>('chunker').register({ id: 'fixed', label: 'Sabit' });
    expect(registry.require('fixed').label).toBe('Sabit');
    expect(() => registry.require('nope')).toThrow('Unknown chunker "nope" (registered: fixed)');
  });

  it('list() returns a copy, so callers cannot mutate the registry', () => {
    const registry = new Registry<Item>('thing').register({ id: 'a', label: 'A' });
    (registry.list() as Item[]).push({ id: 'b', label: 'B' });
    expect(registry.size).toBe(1);
  });
});

describe('createCoreRegistries', () => {
  it('creates one empty registry per component kind', () => {
    const registries = createCoreRegistries();
    expect(Object.keys(registries).sort()).toEqual([
      'chunkers',
      'diagnosisRules',
      'evaluators',
      'generators',
      'loaders',
      'rerankers',
      'retrievers',
      'tokenizers',
    ]);
    for (const registry of Object.values(registries)) expect(registry.size).toBe(0);
  });

  it('returns independent instances', () => {
    expect(createCoreRegistries().chunkers).not.toBe(createCoreRegistries().chunkers);
  });
});
