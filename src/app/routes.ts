import { lazy, type ComponentType } from 'react';
import { DesignSystemPage } from '../pages/DesignSystemPage';
import { OverviewPage } from '../pages/OverviewPage';
import type { RouteLike } from './routeTable';

export interface AppRoute extends RouteLike {
  /** Used for the document title. */
  readonly title: string;
  readonly Page: ComponentType;
  /** Optional page-specific content for the right panel. */
  readonly Inspector?: ComponentType;
  /** Uses the wide content column (tables, side-by-side views). */
  readonly wide?: boolean;
}

export const HOME_PATH = '/learn';

// The lab (pipeline, data, evaluation) is loaded on first visit, so reading
// pages do not download it.
const PipelinePage = lazy(() => import('../lab/ui/PipelinePage').then((m) => ({ default: m.PipelinePage })));
const PipelineInspector = lazy(() => import('../lab/ui/PipelineInspector').then((m) => ({ default: m.PipelineInspector })));
const ComparePage = lazy(() => import('../lab/ui/ComparePage').then((m) => ({ default: m.ComparePage })));
const CompareInspector = lazy(() => import('../lab/ui/CompareInspector').then((m) => ({ default: m.CompareInspector })));

export const ROUTES: readonly AppRoute[] = [
  { path: HOME_PATH, title: 'Genel bakış', Page: OverviewPage },
  { path: '/lab/pipeline', title: 'Boru hattı', Page: PipelinePage, Inspector: PipelineInspector, wide: true },
  { path: '/lab/compare', title: 'Yan yana deney', Page: ComparePage, Inspector: CompareInspector, wide: true },
  { path: '/design-system', title: 'Tasarım sistemi', Page: DesignSystemPage },
];

/** "/" forwards to the learning area until the landing page is built. */
export const REDIRECTS: Readonly<Record<string, string>> = {
  '/': HOME_PATH,
};
