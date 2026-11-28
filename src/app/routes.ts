import type { ComponentType } from 'react';
import { DesignSystemPage } from '../pages/DesignSystemPage';
import { OverviewPage } from '../pages/OverviewPage';
import type { RouteLike } from './routeTable';

export interface AppRoute extends RouteLike {
  /** Used for the document title. */
  readonly title: string;
  readonly Page: ComponentType;
  /** Optional page-specific content for the right panel. */
  readonly Inspector?: ComponentType;
}

export const HOME_PATH = '/learn';

export const ROUTES: readonly AppRoute[] = [
  { path: HOME_PATH, title: 'Genel bakış', Page: OverviewPage },
  { path: '/design-system', title: 'Tasarım sistemi', Page: DesignSystemPage },
];

/** "/" forwards to the learning area until the landing page is built. */
export const REDIRECTS: Readonly<Record<string, string>> = {
  '/': HOME_PATH,
};
