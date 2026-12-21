import { countFlowSteps } from '@braidflow/core';
import { createViewport } from '@braidflow/canvas';
import { checkoutFlow } from './sample-flow.js';

const container = document.getElementById('viewport');
const flowMeta = document.getElementById('flow-meta');
const zoomMeta = document.getElementById('zoom-meta');
const fitBtn = document.getElementById('fit-btn');

if (!container) {
  throw new Error('Missing #viewport element.');
}

if (flowMeta) {
  flowMeta.textContent = `${checkoutFlow.phases.length} phases · ${countFlowSteps(checkoutFlow)} logical steps`;
}

const viewport = createViewport(container, {
  flow: checkoutFlow,
  onCameraChange: (camera) => {
    if (zoomMeta) {
      zoomMeta.textContent = `${Math.round(camera.zoom * 100)}%`;
    }
  },
});

fitBtn?.addEventListener('click', () => {
  viewport.fitToView();
});
