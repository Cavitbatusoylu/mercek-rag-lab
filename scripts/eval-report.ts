/**
 * Writes docs/evaluation.md from src/lab/evaluationReport.ts.
 *
 *   node scripts/eval-report.ts          rewrite the file
 *   node scripts/eval-report.ts --check  only compare; exit 1 if out of date
 *
 * The sources are loaded with import.meta.glob, so the module is run through
 * Vite (ssrLoadModule) instead of plain Node.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createServer } from 'vite';

const root = join(import.meta.dirname, '..');
const target = join(root, 'docs', 'evaluation.md');
const check = process.argv.includes('--check');

const server = await createServer({ root, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
try {
  const mod = (await server.ssrLoadModule('/src/lab/evaluationReport.ts')) as { renderEvaluationReport: () => string };
  const next = mod.renderEvaluationReport();
  let current = '';
  try {
    current = readFileSync(target, 'utf8');
  } catch {
    // Missing file: treated as out of date.
  }
  if (check) {
    if (current !== next) {
      console.error('docs/evaluation.md is out of date. Run: npm run eval:report');
      process.exitCode = 1;
    } else {
      console.log('docs/evaluation.md is up to date.');
    }
  } else if (current === next) {
    console.log('docs/evaluation.md is already up to date.');
  } else {
    writeFileSync(target, next);
    console.log('Wrote docs/evaluation.md');
  }
} finally {
  await server.close();
}
