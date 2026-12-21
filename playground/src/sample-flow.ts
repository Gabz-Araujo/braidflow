import { defineFlow } from '@braidflow/core';

export const checkoutFlow = defineFlow('checkout-pipeline', {
  title: 'Checkout & Fraud Review Pipeline',
  description: 'Sample multi-phase workflow demonstrating chains, parallel fan-outs, branches, and loops.',
})
  .phase(
    'ingest',
    'Ingestion',
    (s) => {
      s.chain(
        'ingest-chain',
        [
          { id: 'receive', label: 'Receive Webhook' },
          { id: 'verify-sig', label: 'Verify Signature' },
          { id: 'schema', label: 'Validate Schema' },
          { id: 'dedup', label: 'Check Idempotency' },
          { id: 'normalize', label: 'Normalize Payload' },
        ],
        'Validate Input'
      );
    },
    { color: '#38bdf8' }
  )
  .phase(
    'risk',
    'Risk Analysis',
    (s) => {
      s.parallel('enrich', 'Enrichment', [
        { id: 'geo', label: 'GeoIP & Device' },
        { id: 'history', label: 'Customer History' },
        { id: 'bin', label: 'Card BIN Check' },
      ])
        .step('score', 'Risk Score')
        .branch('risk-tier', 'Risk Decision', {
          low: {
            label: 'Fast Track',
            weight: 0.8,
            build: (b) => b.step('fast-approve', 'Auto Approve'),
          },
          medium: {
            label: 'AI Agent Review',
            weight: 0.18,
            build: (b) =>
              b.loop('ai-review', { label: 'Agent Review', maxIterations: 3 }, (l) => {
                l.step('llm-eval', 'Evaluate Evidence')
                  .step('bureau-check', 'Query Bureaus')
                  .step('confidence', 'Check Confidence');
              }),
          },
          high: {
            label: 'Block',
            weight: 0.02,
            cold: true,
            build: (b) => b.terminate('block-order', 'Block & Alert', { tone: 'error', cold: true }),
          },
        });
    },
    { color: '#a78bfa' }
  )
  .phase(
    'payment',
    'Settlement',
    (s) => {
      s.step('charge-a', 'Gateway A').branch('settlement-result', 'Fallback', {
        ok: {
          label: 'Captured',
          weight: 0.96,
          build: (b) => b.step('ledger', 'Record Ledger'),
        },
        retry: {
          label: 'Fallback Gateway B',
          weight: 0.038,
          cold: true,
          build: (b) =>
            b.loop('gw-retry', { label: 'Retry Gateway B', maxIterations: 2 }, (l) => {
              l.step('charge-b', 'Charge Gateway B');
            }),
        },
        dlq: {
          label: 'Dead Letter',
          weight: 0.002,
          cold: true,
          build: (b) => b.terminate('send-dlq', 'Send to DLQ', { tone: 'error', cold: true }),
        },
      });
    },
    { color: '#34d399' }
  )
  .phase(
    'fulfillment',
    'Fulfillment',
    (s) => {
      s.parallel('post-sale', 'Post-Sale Fan-Out', [
        { id: 'erp', label: 'Reserve Inventory' },
        { id: 'invoice', label: 'Issue Invoice' },
        { id: 'email', label: 'Send Receipt' },
        { id: 'analytics', label: 'Track Event' },
      ]).terminate('done', 'Order Complete', { tone: 'success' });
    },
    { color: '#fbbf24' }
  )
  .build();
