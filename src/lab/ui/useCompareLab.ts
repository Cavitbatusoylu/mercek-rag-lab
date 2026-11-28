import { useCallback, useEffect, useMemo } from 'react';
import { EVAL_SET } from '../../data/evalSet';
import { navigate, useHashLocation } from '../../lib/router/useHashLocation';
import { compareQuestion, compareReports, type QuestionComparison, type ReportComparison } from '../compare';
import { readCompareState, writeCompareState, type CompareLabState } from '../labState';
import { DEFAULT_CONFIG, getQuestionTrace, getReport, REGISTRIES, STRUCTURAL_CONFIG } from '../runs';

/** A starts from the default settings, B from structural chunking: the first difference worth seeing. */
export const COMPARE_DEFAULTS = { a: DEFAULT_CONFIG, b: STRUCTURAL_CONFIG } as const;

export interface CompareLab {
  readonly state: CompareLabState;
  readonly update: (patch: Partial<CompareLabState>) => void;
  readonly comparison: QuestionComparison;
  readonly report: ReportComparison;
}

const ROUTE_PATH = '/lab/compare';

export function useCompareLab(): CompareLab {
  const { path, query } = useHashLocation();
  const state = useMemo(() => readCompareState(REGISTRIES, EVAL_SET, query, COMPARE_DEFAULTS), [query]);
  // Write the complete state back into the URL (replacing the entry), so a
  // copied link reproduces this run even if a default changes later.
  const canonical = useMemo(() => writeCompareState(state).toString(), [state]);
  useEffect(() => {
    // Only on this page's own route: while the next page loads, this one may
    // still be mounted and must not rewrite the other page's URL.
    if (path !== ROUTE_PATH) return;
    if (canonical !== query.toString()) navigate(path, { query: new URLSearchParams(canonical), replace: true });
  }, [canonical, query, path]);
  const update = useCallback(
    (patch: Partial<CompareLabState>) => navigate(path, { query: writeCompareState({ ...state, ...patch }), replace: true }),
    [path, state],
  );
  const comparison = useMemo(
    () => compareQuestion(getQuestionTrace(state.a, state.questionId), getQuestionTrace(state.b, state.questionId)),
    [state],
  );
  const report = useMemo(() => compareReports(getReport(state.a), getReport(state.b)), [state.a, state.b]);
  return { state, update, comparison, report };
}
