import { countNodesInList } from '@braidflow/core';
import type { FlowDefinition, FlowNode } from '@braidflow/core';

export interface LayoutStation {
  id: string;
  phaseId: string;
  label: string;
  badge?: string;
  kind: FlowNode['kind'];
  x: number;
  y: number;
  color: string;
}

export interface LayoutPhaseBand {
  id: string;
  label: string;
  color: string;
  startX: number;
  endX: number;
  y: number;
  stepCount: number;
}

export interface LayoutBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
}

export interface BasicSpineLayout {
  phases: LayoutPhaseBand[];
  stations: LayoutStation[];
  bounds: LayoutBounds;
}

const DEFAULT_PHASE_PALETTE = ['#38bdf8', '#a78bfa', '#34d399', '#fbbf24', '#fb7185'] as const;
const STATION_GAP = 148;
const PHASE_GAP = 120;
const PHASE_PADDING = 52;

function summarizeNode(node: FlowNode): { label: string; badge?: string } {
  switch (node.kind) {
    case 'step':
      return { label: node.label };
    case 'chain':
      return {
        label: node.label ?? 'Chain',
        badge: `${countNodesInList(node.nodes)} steps`,
      };
    case 'parallel':
      return {
        label: node.label,
        badge: `${node.branches.length} parallel`,
      };
    case 'branch':
      return {
        label: node.label,
        badge: `${node.cases.length} paths`,
      };
    case 'loop':
      return {
        label: node.label,
        badge: node.maxIterations !== undefined ? `max ${node.maxIterations}x` : 'loop',
      };
    case 'terminate':
      return { label: node.label, badge: 'end' };
  }
}

/**
 * Baseline v0.1 layout: places phases sequentially along a single horizontal spine.
 * Compound structures (chains, parallel groups, branches, loops) are currently rendered
 * as summary stations so higher-level layout passes can replace them incrementally.
 */
export function computeBasicSpineLayout(flow: FlowDefinition): BasicSpineLayout {
  const phases: LayoutPhaseBand[] = [];
  const stations: LayoutStation[] = [];

  let cursorX = 0;
  const spineY = 0;

  flow.phases.forEach((phase, phaseIndex) => {
    const color =
      phase.color ?? DEFAULT_PHASE_PALETTE[phaseIndex % DEFAULT_PHASE_PALETTE.length] ?? '#38bdf8';

    const phaseStartX = cursorX;
    const nodeCount = phase.nodes.length;

    if (nodeCount === 0) {
      const emptyEndX = phaseStartX + PHASE_PADDING * 2;
      phases.push({
        id: phase.id,
        label: phase.label,
        color,
        startX: phaseStartX,
        endX: emptyEndX,
        y: spineY,
        stepCount: 0,
      });
      cursorX = emptyEndX + PHASE_GAP;
      return;
    }

    let stationX = phaseStartX + PHASE_PADDING;

    phase.nodes.forEach((node, nodeIndex) => {
      const summary = summarizeNode(node);
      stations.push({
        id: node.id,
        phaseId: phase.id,
        label: summary.label,
        ...(summary.badge !== undefined ? { badge: summary.badge } : {}),
        kind: node.kind,
        x: stationX,
        y: spineY,
        color,
      });

      if (nodeIndex < nodeCount - 1) {
        stationX += STATION_GAP;
      }
    });

    const phaseEndX = stationX + PHASE_PADDING;
    phases.push({
      id: phase.id,
      label: phase.label,
      color,
      startX: phaseStartX,
      endX: phaseEndX,
      y: spineY,
      stepCount: countNodesInList(phase.nodes),
    });

    cursorX = phaseEndX + PHASE_GAP;
  });

  const minX = phases[0]?.startX ?? 0;
  const maxX = phases[phases.length - 1]?.endX ?? 0;
  const minY = -96;
  const maxY = 96;

  return {
    phases,
    stations,
    bounds: {
      minX,
      maxX,
      minY,
      maxY,
      width: Math.max(1, maxX - minX),
      height: maxY - minY,
    },
  };
}
