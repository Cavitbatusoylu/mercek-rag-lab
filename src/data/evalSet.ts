import {
  QUESTION_TAGS,
  type EvalQuestion,
  type EvidenceSpan,
  type QuestionTag,
  type SourceDocument,
} from '../core/types';
import evalJson from './eval/questions.json';

function fail(where: string, message: string): never {
  throw new Error(`questions.json ${where}: ${message}`);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function parseEvidence(value: unknown, where: string): EvidenceSpan {
  if (typeof value !== 'object' || value === null) fail(where, 'evidence must be an object');
  const { sourceId, start, end, quote } = value as Record<string, unknown>;
  if (typeof sourceId !== 'string') fail(where, 'evidence.sourceId must be a string');
  if (!isNonNegativeInteger(start) || !isNonNegativeInteger(end)) {
    fail(where, 'evidence.start/end must be non-negative integers');
  }
  if (typeof quote !== 'string') fail(where, 'evidence.quote must be a string');
  return { sourceId, start, end, quote };
}

/** Checks the JSON shape. Content rules live in validateEvalSet(). */
export function parseEvalSet(json: unknown): EvalQuestion[] {
  if (typeof json !== 'object' || json === null || !Array.isArray((json as { questions?: unknown }).questions)) {
    throw new Error('questions.json must be an object with a "questions" array');
  }
  const questions = (json as { questions: unknown[] }).questions;
  return questions.map((entry, index) => {
    const where = `question #${index + 1}`;
    if (typeof entry !== 'object' || entry === null) fail(where, 'not an object');
    const { id, question, answerable, answer, evidence, tags } = entry as Record<string, unknown>;
    if (typeof id !== 'string') fail(where, 'id must be a string');
    if (typeof question !== 'string') fail(id, 'question must be a string');
    if (typeof answerable !== 'boolean') fail(id, 'answerable must be a boolean');
    if (answer !== null && typeof answer !== 'string') fail(id, 'answer must be a string or null');
    if (!Array.isArray(evidence)) fail(id, 'evidence must be an array');
    if (!Array.isArray(tags) || !tags.every((tag) => (QUESTION_TAGS as readonly unknown[]).includes(tag))) {
      fail(id, `tags must be from: ${QUESTION_TAGS.join(', ')}`);
    }
    return {
      id,
      question,
      answerable,
      answer,
      evidence: evidence.map((span, spanIndex) => parseEvidence(span, `${id} evidence #${spanIndex + 1}`)),
      tags: tags as QuestionTag[],
    };
  });
}

const TURKISH_SPECIFIC = /[çğıöşüÇĞİÖŞÜ]/;

/**
 * Content rules for the evaluation set. Returns human-readable problems;
 * an empty array means the set is valid against the given sources.
 */
export function validateEvalSet(
  questions: readonly EvalQuestion[],
  sources: readonly SourceDocument[],
): string[] {
  const issues: string[] = [];
  const byId = new Map(sources.map((source) => [source.id, source]));
  const seenIds = new Set<string>();

  questions.forEach((q, index) => {
    const expectedId = `q${String(index + 1).padStart(2, '0')}`;
    if (q.id !== expectedId) issues.push(`${q.id}: expected id ${expectedId} (ids are sequential)`);
    if (seenIds.has(q.id)) issues.push(`${q.id}: duplicate id`);
    seenIds.add(q.id);
    if (!q.question.trim()) issues.push(`${q.id}: empty question`);

    if (q.answerable) {
      if (q.evidence.length === 0) issues.push(`${q.id}: answerable but has no evidence`);
      if (!q.answer?.trim()) issues.push(`${q.id}: answerable but has no reference answer`);
    } else {
      if (q.evidence.length > 0) issues.push(`${q.id}: unanswerable but has evidence`);
      if (q.answer !== null) issues.push(`${q.id}: unanswerable must have answer null`);
    }

    q.evidence.forEach((span, spanIndex) => {
      const where = `${q.id} evidence #${spanIndex + 1}`;
      const source = byId.get(span.sourceId);
      if (!source) {
        issues.push(`${where}: unknown source "${span.sourceId}"`);
        return;
      }
      if (span.start >= span.end || span.end > source.text.length) {
        issues.push(`${where}: range [${span.start}, ${span.end}) is outside "${source.id}"`);
        return;
      }
      const actual = source.text.slice(span.start, span.end);
      if (actual !== span.quote) {
        issues.push(`${where}: text at [${span.start}, ${span.end}) does not match the quote (run npm run eval:sync)`);
      }
      if (span.quote !== span.quote.trim()) issues.push(`${where}: quote has leading or trailing whitespace`);
    });

    // Structural tags must agree with the data, so they never mislead.
    const sourceIds = new Set(q.evidence.map((span) => span.sourceId));
    const usesTable = q.evidence.some((span) => byId.get(span.sourceId)?.type === 'csv');
    const expectTag = (tag: QuestionTag, expected: boolean) => {
      if (q.tags.includes(tag) !== expected) {
        issues.push(`${q.id}: tag "${tag}" should be ${expected ? 'present' : 'absent'}`);
      }
    };
    expectTag('unanswerable', !q.answerable);
    expectTag('multi-evidence', q.evidence.length > 1);
    expectTag('cross-source', sourceIds.size > 1);
    expectTag('table', usesTable);

    if (q.tags.includes('diacritics') && TURKISH_SPECIFIC.test(q.question)) {
      issues.push(`${q.id}: tagged "diacritics" but the question uses Turkish-specific letters`);
    }
    if (q.tags.includes('casing')) {
      const haystack = q.question + q.evidence.map((span) => span.quote).join('');
      if (!/[İI]/.test(haystack)) issues.push(`${q.id}: tagged "casing" but contains no "İ" or "I"`);
    }
    if (new Set(q.tags).size !== q.tags.length) issues.push(`${q.id}: duplicate tags`);
  });

  return issues;
}

/** The bundled set. Its content is checked against SOURCES by evalSet.test.ts. */
export const EVAL_SET: readonly EvalQuestion[] = parseEvalSet(evalJson);
