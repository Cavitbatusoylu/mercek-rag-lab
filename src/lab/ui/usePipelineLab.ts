import { useCallback, useEffect, useMemo } from 'react';
import type { QueryTrace, QuestionTrace } from '../../core/pipeline/trace';
import { EVAL_SET } from '../../data/evalSet';
import { navigate, useHashLocation } from '../../lib/router/useHashLocation';
import { readPipelineState, writePipelineState, type PipelineLabState } from '../labState';
import { getQueryTrace, getQuestionTrace, REGISTRIES } from '../runs';

export interface PipelineLab {
  readonly state: PipelineLabState;
  readonly update: (patch: Partial<PipelineLabState>) => void;
  readonly trace: QueryTrace;
  /** Present only for evaluation questions, where the evidence is known. */
  readonly questionTrace: QuestionTrace | null;
}

/**
 * Lab state for the pipeline page and its side panel. The URL is the single
 * source of truth: both read it, and every change rewrites it, so what is
 * on screen is always what a copied link reproduces.
 */
const ROUTE_PATH = '/lab/pipeline';

export function usePipelineLab(): PipelineLab {
  const { path, query } = useHashLocation();
  const state = useMemo(() => readPipelineState(REGISTRIES, EVAL_SET, query), [query]);
  // Write the complete state back into the URL (replacing the entry), so a
  // copied link reproduces this run even if a default changes later.
  const canonical = useMemo(() => writePipelineState(state).toString(), [state]);
  useEffect(() => {
    // Only on this page's own route: while the next page loads, this one may
    // still be mounted and must not rewrite the other page's URL.
    if (path !== ROUTE_PATH) return;
    if (canonical !== query.toString()) navigate(path, { query: new URLSearchParams(canonical), replace: true });
  }, [canonical, query, path]);
  const update = useCallback(
    (patch: Partial<PipelineLabState>) => navigate(path, { query: writePipelineState({ ...state, ...patch }), replace: true }),
    [path, state],
  );
  const questionTrace = useMemo(
    () => (state.query.kind === 'question' ? getQuestionTrace(state.config, state.query.questionId) : null),
    [state],
  );
  const trace = useMemo(
    () => questionTrace ?? getQueryTrace(state.config, state.query.kind === 'free' ? state.query.text : ''),
    [questionTrace, state],
  );
  return { state, update, trace, questionTrace };
}
