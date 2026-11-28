/**
 * Recomputes the character ranges of the evaluation set from its quotes.
 *
 *   node scripts/sync-eval-offsets.ts          rewrite questions.json
 *   node scripts/sync-eval-offsets.ts --check  only report; exit 1 if out of date
 *
 * Each evidence quote must occur in its source. If it occurs more than once,
 * the existing start offset decides which occurrence is meant; otherwise
 * the script stops and asks for one to be chosen by hand.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { canonicalizeSourceText } from '../src/data/text.ts';

interface Evidence {
  sourceId: string;
  start: number;
  end: number;
  quote: string;
}
interface Question {
  id: string;
  evidence: Evidence[];
}
interface EvalFile {
  questions: Question[];
}

const dataDir = join(import.meta.dirname, '..', 'src', 'data');
const evalPath = join(dataDir, 'eval', 'questions.json');
const checkOnly = process.argv.includes('--check');

const catalog = JSON.parse(readFileSync(join(dataDir, 'sources', 'sources.json'), 'utf8')) as {
  id: string;
  fileName: string;
}[];
const texts = new Map(
  catalog.map((entry) => [
    entry.id,
    canonicalizeSourceText(readFileSync(join(dataDir, 'sources', entry.fileName), 'utf8')),
  ]),
);

function occurrences(text: string, quote: string): number[] {
  const found: number[] = [];
  for (let at = text.indexOf(quote); at !== -1; at = text.indexOf(quote, at + 1)) found.push(at);
  return found;
}

const original = readFileSync(evalPath, 'utf8');
const data = JSON.parse(original) as EvalFile;
const errors: string[] = [];
let changed = 0;

for (const question of data.questions) {
  question.evidence.forEach((span, index) => {
    const where = `${question.id} evidence #${index + 1}`;
    const text = texts.get(span.sourceId);
    if (text === undefined) {
      errors.push(`${where}: unknown source "${span.sourceId}"`);
      return;
    }
    const quote = canonicalizeSourceText(span.quote);
    const hits = occurrences(text, quote);
    if (hits.length === 0) {
      errors.push(`${where}: quote not found in "${span.sourceId}"`);
      return;
    }
    const start = hits.length === 1 ? hits[0] : hits.find((hit) => hit === span.start);
    if (start === undefined) {
      errors.push(`${where}: quote occurs ${hits.length} times (offsets ${hits.join(', ')}); set "start" to one of them`);
      return;
    }
    const end = start + quote.length;
    if (span.start !== start || span.end !== end || span.quote !== quote) {
      changed += 1;
      span.start = start;
      span.end = end;
      span.quote = quote;
    }
  });
}

if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}

const output = `${JSON.stringify(data, null, 2)}\n`;
if (checkOnly) {
  if (output !== original) {
    console.error(`questions.json is out of date (${changed} span(s) differ). Run: npm run eval:sync`);
    process.exit(1);
  }
  console.log('questions.json offsets are up to date.');
} else {
  writeFileSync(evalPath, output);
  console.log(`Updated ${changed} span(s) in questions.json.`);
}
