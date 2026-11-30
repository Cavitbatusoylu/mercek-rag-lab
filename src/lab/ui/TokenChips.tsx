import { m } from 'motion/react';
import type { TokenizerModel } from '../../core/components';
import { formatDecimal, formatInteger } from '../format';
import { tokenizeWords } from '../turkish';

/**
 * One tokenizer's output, word by word. Neighbouring tokens alternate in
 * shade so their boundaries are visible; tokens missing from the
 * vocabulary get a dashed outline and a text marker, not only a colour.
 */
export function TokenChips({ model, text, label }: { model: TokenizerModel; text: string; label: string }) {
  const words = tokenizeWords(model, text);
  const tokens = words.reduce((sum, word) => sum + word.tokens.length, 0);
  const unknown = words.reduce((sum, word) => sum + word.unknown, 0);

  return (
    <div className="space-y-3">
      <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <div className="flex gap-1.5">
          <dt className="text-ink-muted">Sözcük:</dt>
          <dd className="font-medium tabular-nums">{formatInteger(words.length)}</dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-ink-muted">Token:</dt>
          <dd className="font-medium tabular-nums">{formatInteger(tokens)}</dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-ink-muted">Sözcük başına token:</dt>
          <dd className="font-medium tabular-nums">
            {words.length === 0 ? '—' : formatDecimal(Number((tokens / words.length).toFixed(2)))}
          </dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-ink-muted">Sözlükte olmayan token:</dt>
          <dd className="font-medium tabular-nums">{formatInteger(unknown)}</dd>
        </div>
        {model.vocabularySize !== undefined && (
          <div className="flex gap-1.5">
            <dt className="text-ink-muted">Sözlük boyutu:</dt>
            <dd className="font-medium tabular-nums">{formatInteger(model.vocabularySize)}</dd>
          </div>
        )}
      </dl>
      <p className="text-xs text-ink-muted">Yalnızca sözcüklerin içindeki token’lar sayılır; noktalama işaretleri sayılmaz ve gösterilmez.</p>
      <ul className="flex flex-wrap gap-x-3 gap-y-2" aria-label={`${label}: sözcüklerin token’ları`}>
        {words.map((word, wordIndex) => (
          <m.li
            key={`${word.start}-${word.word}-${word.tokens.length}`}
            className="flex"
            initial={{ opacity: 0, y: 6, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30, delay: Math.min(wordIndex, 20) * 0.015 }}
          >
            <span className="sr-only">
              {word.word}: {word.tokens.length} token ({word.tokens.map((t) => t.text).join(', ')})
              {word.unknown > 0 ? `, ${word.unknown} tanesi sözlükte yok` : ''}.
            </span>
            <span aria-hidden="true" className="flex">
              {word.tokens.map((token, index) => (
                <span
                  key={token.range.start}
                  title={token.id === undefined ? 'Sözlükte yok' : `Sözlük kimliği ${token.id}`}
                  className={
                    'border px-1 py-0.5 font-mono text-sm first:rounded-l-sm last:rounded-r-sm ' +
                    (token.id === undefined
                      ? 'border-dashed border-danger bg-danger-soft text-danger'
                      : index % 2 === 0
                        ? 'border-line bg-accent-soft'
                        : 'border-line bg-sunken')
                  }
                >
                  {token.text}
                  {token.id === undefined && <sup className="ml-0.5 font-sans text-xs">?</sup>}
                </span>
              ))}
            </span>
          </m.li>
        ))}
      </ul>
    </div>
  );
}
