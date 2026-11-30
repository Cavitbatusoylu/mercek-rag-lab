import { describe, expect, it } from 'vitest';
import { NAVIGATION } from '../app/navigation';
import { CONCEPT_EDGES, CONCEPTS, neighbours, TOUR } from './conceptMap';

describe('concept map data', () => {
  const ids = new Set(CONCEPTS.map((node) => node.id));

  it('tours every concept exactly once', () => {
    expect([...TOUR].sort()).toEqual([...ids].sort());
  });

  it('has unique nodes inside the viewBox', () => {
    expect(ids.size).toBe(CONCEPTS.length);
    for (const node of CONCEPTS) {
      expect(node.x).toBeGreaterThanOrEqual(60);
      expect(node.x).toBeLessThanOrEqual(940);
      expect(node.y).toBeGreaterThanOrEqual(40);
      expect(node.y).toBeLessThanOrEqual(600);
    }
  });

  it('connects existing nodes only, and every node has a connection', () => {
    for (const edge of CONCEPT_EDGES) {
      expect(ids.has(edge.from), edge.from).toBe(true);
      expect(ids.has(edge.to), edge.to).toBe(true);
      expect(edge.from).not.toBe(edge.to);
    }
    for (const node of CONCEPTS) expect(neighbours(node.id).length, node.id).toBeGreaterThan(0);
  });

  it('links only to pages that exist in the navigation and are available', () => {
    const available = new Set(NAVIGATION.flatMap((group) => group.items).filter((item) => item.status === 'available').map((item) => item.path));
    for (const node of CONCEPTS) {
      expect(node.links.length, node.id).toBeGreaterThan(0);
      for (const link of node.links) expect(available.has(link.path), `${node.id} → ${link.path}`).toBe(true);
    }
  });

  it('has every concept, the answer generator included, available in the app', () => {
    expect(CONCEPTS.filter((node) => !node.inLab).map((node) => node.id)).toEqual([]);
    expect(CONCEPTS.find((node) => node.id === 'generator')?.links.map((link) => link.path)).toContain('/lab/pipeline');
  });
});
