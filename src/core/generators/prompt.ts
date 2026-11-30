import { describeChunk } from '../pipeline/format';
import type { ScoredChunk } from '../types';

/**
 * The prompt a language-model generator would receive: the presented chunks,
 * numbered as the answer cites them, followed by the question. Mercek builds
 * it from the real presented chunks so it can be inspected and copied; it is
 * never sent anywhere.
 */
export function buildPrompt(question: string, chunks: readonly ScoredChunk[]): string {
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
