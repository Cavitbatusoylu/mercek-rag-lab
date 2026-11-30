import type { PipelineConfig } from '../core/pipeline/config';
import type { CoreRegistries } from '../core/registry';
import type { EvalQuestion } from '../core/types';
import { readConfig, writeConfig } from './configCodec';

/**
 * The lab keeps its whole state in the URL hash query, so the page, the
 * side panel and a shared link always agree on what is being shown.
 */

export const LAB_STAGES = ['loading', 'chunking', 'retrieval', 'ranking', 'generation', 'evaluation'] as const;
export type LabStage = (typeof LAB_STAGES)[number];

/** Either an evaluation question (with known evidence) or a free-text query. */
export type LabQuery =
  | { readonly kind: 'question'; readonly questionId: string }
  | { readonly kind: 'free'; readonly text: string };

export interface PipelineLabState {
  readonly config: PipelineConfig;
  readonly query: LabQuery;
  readonly stage: LabStage;
}

export interface CompareLabState {
  readonly a: PipelineConfig;
  readonly b: PipelineConfig;
  readonly questionId: string;
}

export const MAX_QUERY_LENGTH = 300;

function readQuestionId(params: URLSearchParams, questions: readonly EvalQuestion[]): string {
  const requested = params.get('q');
  const fallback = questions[0]?.id;
  if (fallback === undefined) throw new Error('The evaluation set is empty');
  return requested !== null && questions.some((question) => question.id === requested) ? requested : fallback;
}

export function readPipelineState(
  registries: CoreRegistries,
  questions: readonly EvalQuestion[],
  params: URLSearchParams,
): PipelineLabState {
  const text = (params.get('query') ?? '').trim().slice(0, MAX_QUERY_LENGTH);
  const query: LabQuery =
    text.length > 0 && !params.has('q')
      ? { kind: 'free', text }
      : { kind: 'question', questionId: readQuestionId(params, questions) };
  const requestedStage = params.get('stage');
  const stage = LAB_STAGES.find((candidate) => candidate === requestedStage) ?? 'loading';
  return { config: readConfig(registries, params), query, stage };
}

export function writePipelineState(state: PipelineLabState): URLSearchParams {
  const params = new URLSearchParams();
  if (state.query.kind === 'question') params.set('q', state.query.questionId);
  else params.set('query', state.query.text);
  params.set('stage', state.stage);
  return writeConfig(params, state.config);
}

export function readCompareState(
  registries: CoreRegistries,
  questions: readonly EvalQuestion[],
  params: URLSearchParams,
  defaults: { readonly a: PipelineConfig; readonly b: PipelineConfig },
): CompareLabState {
  return {
    a: readConfig(registries, params, 'a.', defaults.a),
    b: readConfig(registries, params, 'b.', defaults.b),
    questionId: readQuestionId(params, questions),
  };
}

export function writeCompareState(state: CompareLabState): URLSearchParams {
  const params = new URLSearchParams();
  params.set('q', state.questionId);
  writeConfig(params, state.a, 'a.');
  writeConfig(params, state.b, 'b.');
  return params;
}
