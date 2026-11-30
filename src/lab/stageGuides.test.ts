import { describe, expect, it } from 'vitest';
import { STAGE_GUIDES } from './stageGuides';

describe('stage guides', () => {
  it('covers every stage the lab shows as its own view', () => {
    for (const stage of ['loading', 'chunking', 'retrieval', 'ranking', 'generation', 'evaluation'] as const) {
      const guide = STAGE_GUIDES[stage];
      expect(guide, stage).toBeDefined();
      expect(guide!.simply.length).toBeGreaterThan(40);
      expect(guide!.why.length).toBeGreaterThan(20);
      expect(guide!.tryThis.length).toBeGreaterThan(0);
    }
  });
});
