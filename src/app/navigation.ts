/**
 * Navigation registry for the left panel.
 *
 * `planned` items are shown so the structure of the course is visible, but
 * they are rendered as plain, non-interactive text: there is no route behind
 * them yet, so nothing pretends to work.
 */

export type NavItemStatus = 'available' | 'planned';

export interface NavItem {
  readonly id: string;
  readonly label: string;
  readonly path: string;
  readonly status: NavItemStatus;
}

export interface NavGroup {
  readonly id: string;
  readonly label: string;
  readonly items: readonly NavItem[];
}

export const NAVIGATION: readonly NavGroup[] = [
  {
    id: 'start',
    label: 'Başlangıç',
    items: [{ id: 'overview', label: 'Genel bakış', path: '/learn', status: 'available' }],
  },
  {
    id: 'lessons',
    label: 'Dersler',
    items: [
      { id: 'lesson-rag', label: 'RAG nedir?', path: '/learn/what-is-rag', status: 'planned' },
      { id: 'lesson-tokens', label: 'Tokenizer ve token kavramı', path: '/learn/tokens', status: 'planned' },
      { id: 'concept-map', label: 'Kavram haritası', path: '/learn/concept-map', status: 'planned' },
    ],
  },
  {
    id: 'lab',
    label: 'Laboratuvar',
    items: [
      { id: 'pipeline', label: 'Boru hattı', path: '/lab/pipeline', status: 'available' },
      { id: 'compare', label: 'Yan yana deney', path: '/lab/compare', status: 'available' },
      { id: 'turkish', label: 'Türkçe katmanı', path: '/lab/turkish', status: 'planned' },
    ],
  },
  {
    id: 'project',
    label: 'Proje',
    items: [
      { id: 'design-system', label: 'Tasarım sistemi', path: '/design-system', status: 'available' },
    ],
  },
];
