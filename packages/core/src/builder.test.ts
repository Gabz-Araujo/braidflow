import { describe, expect, it } from 'vitest';
import { countFlowSteps, defineFlow } from './index.js';

describe('defineFlow', () => {
  it('builds a semantic multi-phase flow and counts nested steps accurately', () => {
    const flow = defineFlow('checkout', { title: 'Checkout Pipeline' })
      .phase('ingest', 'Ingestion', (s) => {
        s.chain('validation', [
          { id: 'recv', label: 'Receive Webhook' },
          { id: 'auth', label: 'Verify Signature' },
          { id: 'schema', label: 'Validate Schema' },
        ]);
      })
      .phase('risk', 'Risk Analysis', (s) => {
        s.parallel('enrich', 'Enrichment', [
          { id: 'geo', label: 'GeoIP' },
          { id: 'bin', label: 'BIN Lookup' },
        ])
          .step('score', 'Compute Score')
          .branch('decision', 'Risk Tier', {
            low: {
              label: 'Fast Track',
              weight: 0.8,
              build: (b) => b.step('approve', 'Approve'),
            },
            medium: {
              label: 'AI Review',
              weight: 0.18,
              build: (b) =>
                b.loop('ai-loop', { label: 'Agent Review', maxIterations: 3 }, (l) => {
                  l.step('eval', 'Evaluate Evidence').step('check', 'Verify Confidence');
                }),
            },
            high: {
              label: 'Block',
              weight: 0.02,
              cold: true,
              build: (b) => b.terminate('block', 'Block Order', { tone: 'error', cold: true }),
            },
          });
      })
      .build();

    expect(flow.id).toBe('checkout');
    expect(flow.phases).toHaveLength(2);
    // 3 (chain) + 2 (parallel) + 1 (score) + 1 (approve) + 2 (loop body) + 1 (block) = 10
    expect(countFlowSteps(flow)).toBe(10);
  });

  it('rejects duplicate phase ids', () => {
    const builder = defineFlow('dup', { title: 'Duplicate Test' }).phase('p1', 'One', () => {});
    expect(() => builder.phase('p1', 'Two', () => {})).toThrow(/Duplicate phase id/);
  });
});
