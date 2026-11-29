import { lazy, type ComponentType } from 'react';
import { LandingPage } from '../pages/landing/LandingPage';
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
  /**
   * "landing" renders the page full-width without the side panels.
   * "workspace" keeps the top bar but gives the page the whole area below
   * it (the page lays out its own columns); navigation opens as a drawer.
   */
  readonly layout?: 'shell' | 'landing' | 'workspace';
}

/** The landing page. */
export const LANDING_PATH = '/';

export const HOME_PATH = '/learn';

// The lab (pipeline, data, evaluation) is loaded on first visit, so reading
// pages do not download it.
const DesignSystemPage = lazy(() => import('../pages/DesignSystemPage').then((m) => ({ default: m.DesignSystemPage })));
const WorkspacePage = lazy(() => import('../workspace/ui/WorkspacePage').then((m) => ({ default: m.WorkspacePage })));
const PipelinePage = lazy(() => import('../lab/ui/PipelinePage').then((m) => ({ default: m.PipelinePage })));
const PipelineInspector = lazy(() => import('../lab/ui/PipelineInspector').then((m) => ({ default: m.PipelineInspector })));
const ComparePage = lazy(() => import('../lab/ui/ComparePage').then((m) => ({ default: m.ComparePage })));
const TurkishPage = lazy(() => import('../lab/ui/TurkishPage').then((m) => ({ default: m.TurkishPage })));
const WhatIsRagLesson = lazy(() => import('../learn/ui/WhatIsRagLesson').then((m) => ({ default: m.WhatIsRagLesson })));
const TokensLesson = lazy(() => import('../learn/ui/TokensLesson').then((m) => ({ default: m.TokensLesson })));
const ConceptMapPage = lazy(() => import('../learn/ui/ConceptMapPage').then((m) => ({ default: m.ConceptMapPage })));
const CompareInspector = lazy(() => import('../lab/ui/CompareInspector').then((m) => ({ default: m.CompareInspector })));

export const ROUTES: readonly AppRoute[] = [
  { path: LANDING_PATH, title: 'Türkçe odaklı RAG laboratuvarı', Page: LandingPage, layout: 'landing' },
  { path: HOME_PATH, title: 'Genel bakış', Page: OverviewPage },
  { path: '/learn/what-is-rag', title: 'RAG nedir?', Page: WhatIsRagLesson },
  { path: '/learn/tokens', title: 'Tokenizer ve token kavramı', Page: TokensLesson },
  { path: '/learn/concept-map', title: 'Kavram haritası', Page: ConceptMapPage, wide: true },
  { path: '/lab/workspace', title: 'Proje alanı', Page: WorkspacePage, layout: 'workspace' },
  { path: '/lab/pipeline', title: 'Boru hattı', Page: PipelinePage, Inspector: PipelineInspector, wide: true },
  { path: '/lab/compare', title: 'Yan yana deney', Page: ComparePage, Inspector: CompareInspector, wide: true },
  { path: '/lab/turkish', title: 'Türkçe katmanı', Page: TurkishPage, wide: true },
  { path: '/design-system', title: 'Tasarım sistemi', Page: DesignSystemPage },
];

/** No forwarding is needed now that "/" has its own page; kept for old links. */
export const REDIRECTS: Readonly<Record<string, string>> = {
  '/home': LANDING_PATH,
};
