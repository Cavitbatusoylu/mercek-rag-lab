import type {
  Chunker,
  DiagnosisRule,
  Evaluator,
  Generator,
  Loader,
  Reranker,
  Retriever,
  Tokenizer,
} from './components';

/**
 * An ordered collection of components of one kind, keyed by id.
 * Registration order is preserved so lists in the UI are stable.
 */
export class Registry<T extends { readonly id: string }> {
  readonly kind: string;
  private readonly items = new Map<string, T>();

  constructor(kind: string) {
    this.kind = kind;
  }

  register(item: T): this {
    if (!item.id.trim()) {
      throw new Error(`Cannot register a ${this.kind} with an empty id`);
    }
    if (this.items.has(item.id)) {
      throw new Error(`A ${this.kind} with id "${item.id}" is already registered`);
    }
    this.items.set(item.id, item);
    return this;
  }

  has(id: string): boolean {
    return this.items.has(id);
  }

  get(id: string): T | undefined {
    return this.items.get(id);
  }

  /** Like get(), but fails loudly with the list of known ids. */
  require(id: string): T {
    const item = this.items.get(id);
    if (!item) {
      const known = [...this.items.keys()].join(', ') || 'none';
      throw new Error(`Unknown ${this.kind} "${id}" (registered: ${known})`);
    }
    return item;
  }

  list(): readonly T[] {
    return [...this.items.values()];
  }

  get size(): number {
    return this.items.size;
  }
}

export interface CoreRegistries {
  readonly loaders: Registry<Loader>;
  readonly chunkers: Registry<Chunker>;
  readonly tokenizers: Registry<Tokenizer>;
  readonly retrievers: Registry<Retriever>;
  readonly rerankers: Registry<Reranker>;
  readonly generators: Registry<Generator>;
  readonly evaluators: Registry<Evaluator>;
  readonly diagnosisRules: Registry<DiagnosisRule>;
}

/** A fresh, empty set of registries (no global state; tests get their own). */
export function createCoreRegistries(): CoreRegistries {
  return {
    loaders: new Registry<Loader>('loader'),
    chunkers: new Registry<Chunker>('chunker'),
    tokenizers: new Registry<Tokenizer>('tokenizer'),
    retrievers: new Registry<Retriever>('retriever'),
    rerankers: new Registry<Reranker>('reranker'),
    generators: new Registry<Generator>('generator'),
    evaluators: new Registry<Evaluator>('evaluator'),
    diagnosisRules: new Registry<DiagnosisRule>('diagnosis rule'),
  };
}
