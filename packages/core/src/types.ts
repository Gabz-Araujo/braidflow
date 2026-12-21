export type TerminateTone = 'success' | 'warning' | 'error';

export interface StepInput {
  id: string;
  label: string;
  subtitle?: string;
  weight?: number;
  cold?: boolean;
  metadata?: Record<string, unknown>;
}

export interface StepNode extends StepInput {
  kind: 'step';
}

export interface ChainNode {
  kind: 'chain';
  id: string;
  label?: string;
  nodes: FlowNode[];
}

export interface ParallelNode {
  kind: 'parallel';
  id: string;
  label: string;
  branches: FlowNode[];
}

export interface BranchCase {
  key: string;
  label: string;
  weight?: number;
  cold?: boolean;
  nodes: FlowNode[];
}

export interface BranchNode {
  kind: 'branch';
  id: string;
  label: string;
  cases: BranchCase[];
}

export interface LoopNode {
  kind: 'loop';
  id: string;
  label: string;
  maxIterations?: number;
  body: FlowNode[];
}

export interface TerminateNode {
  kind: 'terminate';
  id: string;
  label: string;
  tone?: TerminateTone;
  cold?: boolean;
}

export type FlowNode =
  | StepNode
  | ChainNode
  | ParallelNode
  | BranchNode
  | LoopNode
  | TerminateNode;

export interface PhaseOptions {
  color?: string;
}

export interface Phase {
  id: string;
  label: string;
  color?: string;
  nodes: FlowNode[];
}

export interface FlowOptions {
  title: string;
  description?: string;
}

export interface FlowDefinition {
  id: string;
  title: string;
  description?: string;
  phases: Phase[];
}

export function countNodesInList(nodes: readonly FlowNode[]): number {
  let count = 0;
  for (const node of nodes) {
    switch (node.kind) {
      case 'step':
      case 'terminate':
        count += 1;
        break;
      case 'chain':
        count += countNodesInList(node.nodes);
        break;
      case 'parallel':
        count += countNodesInList(node.branches);
        break;
      case 'branch':
        for (const branchCase of node.cases) {
          count += countNodesInList(branchCase.nodes);
        }
        break;
      case 'loop':
        count += countNodesInList(node.body);
        break;
    }
  }
  return count;
}

export function countFlowSteps(flow: FlowDefinition): number {
  return flow.phases.reduce((sum, phase) => sum + countNodesInList(phase.nodes), 0);
}
