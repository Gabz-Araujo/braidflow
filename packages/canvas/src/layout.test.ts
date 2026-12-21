import { describe, expect, it } from 'vitest';
import { defineFlow } from '@braidflow/core';
import { computeBasicSpineLayout } from './layout.js';

describe('computeBasicSpineLayout', () => {
  it('places phases left-to-right with non-overlapping horizontal bounds', () => {
    const flow = defineFlow('sample', { title: 'Sample' })
      .phase('p1', 'Phase One', (s) => {
        s.step('a', 'Alpha').step('b', 'Beta');
      })
      .phase('p2', 'Phase Two', (s) => {
        s.parallel('par', 'Fan-Out', [
          { id: 'c', label: 'Gamma' },
          { id: 'd', label: 'Delta' },
        ]);
      })
      .build();

    const layout = computeBasicSpineLayout(flow);

    expect(layout.phases).toHaveLength(2);
    expect(layout.stations).toHaveLength(3);
    expect(layout.phases[0]!.endX).toBeLessThan(layout.phases[1]!.startX);
    expect(layout.stations[2]!.badge).toBe('2 parallel');
    expect(layout.bounds.width).toBeGreaterThan(0);
  });
});
