import { fixedSizeChunker } from './chunkers/fixedSize';
import { structuralChunker } from './chunkers/structural';
import { mrrEvaluator, ndcgEvaluator, recallEvaluator } from './evaluators/metrics';
import { csvLoader, markdownLoader, textLoader } from './loaders/loaders';
import { DIAGNOSIS_RULES } from './pipeline/diagnosis';
import { createCoreRegistries, type CoreRegistries } from './registry';
import { bm25Retriever } from './retrievers/bm25';
import { bpeTokenizer, characterTokenizer, wordTokenizer } from './tokenizers/tokenizers';

/**
 * Registries pre-filled with the built-in v0.1 components, in display order.
 * A new component is added by registering it (here or from its own module);
 * the components above do not need to change.
 *
 * v0.1 ships no reranker (the interface exists for the architecture).
 */
export function createDefaultRegistries(): CoreRegistries {
  const registries = createCoreRegistries();
  registries.loaders.register(textLoader).register(markdownLoader).register(csvLoader);
  registries.chunkers.register(fixedSizeChunker).register(structuralChunker);
  registries.tokenizers.register(wordTokenizer).register(characterTokenizer).register(bpeTokenizer);
  registries.retrievers.register(bm25Retriever);
  registries.evaluators.register(recallEvaluator).register(mrrEvaluator).register(ndcgEvaluator);
  for (const rule of DIAGNOSIS_RULES) registries.diagnosisRules.register(rule);
  return registries;
}
