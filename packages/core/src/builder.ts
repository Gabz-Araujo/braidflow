import type {
  BranchCase,
  FlowDefinition,
  FlowNode,
  FlowOptions,
  Phase,
  PhaseOptions,
  StepInput,
  TerminateTone,
} from './types.js';

export interface BranchCaseBuilderConfig {
  label: string;
  weight?: number;
  cold?: boolean;
  build: (seq: SequenceBuilder) => void;
}

export interface LoopConfig {
  label: string;
  maxIterations?: number;
}

export class SequenceBuilder {
  private readonly nodes: FlowNode[] = [];

  step(id: string, label: string, extra?: Omit<StepInput, 'id' | 'label'>): this {
    this.nodes.push({
      kind: 'step',
      id,
      label,
      ...extra,
    });
    return this;
  }

  chain(id: string, steps: readonly StepInput[], label?: string): this {
    const chainNode: FlowNode = {
      kind: 'chain',
      id,
      ...(label !== undefined ? { label } : {}),
      nodes: steps.map((s) => ({ kind: 'step', ...s })),
    };
    this.nodes.push(chainNode);
    return this;
  }

  parallel(id: string, label: string, branches: readonly StepInput[]): this {
    this.nodes.push({
      kind: 'parallel',
      id,
      label,
      branches: branches.map((b) => ({ kind: 'step', ...b })),
    });
    return this;
  }

  branch(id: string, label: string, cases: Record<string, BranchCaseBuilderConfig>): this {
    const builtCases: BranchCase[] = Object.entries(cases).map(([key, config]) => {
      const sub = new SequenceBuilder();
      config.build(sub);
      return {
        key,
        label: config.label,
        ...(config.weight !== undefined ? { weight: config.weight } : {}),
        ...(config.cold !== undefined ? { cold: config.cold } : {}),
        nodes: sub.toNodes(),
      };
    });

    this.nodes.push({
      kind: 'branch',
      id,
      label,
      cases: builtCases,
    });
    return this;
  }

  loop(id: string, config: LoopConfig, build: (seq: SequenceBuilder) => void): this {
    const sub = new SequenceBuilder();
    build(sub);
    this.nodes.push({
      kind: 'loop',
      id,
      label: config.label,
      ...(config.maxIterations !== undefined ? { maxIterations: config.maxIterations } : {}),
      body: sub.toNodes(),
    });
    return this;
  }

  terminate(
    id: string,
    label: string,
    options?: { tone?: TerminateTone; cold?: boolean }
  ): this {
    this.nodes.push({
      kind: 'terminate',
      id,
      label,
      ...(options?.tone !== undefined ? { tone: options.tone } : {}),
      ...(options?.cold !== undefined ? { cold: options.cold } : {}),
    });
    return this;
  }

  toNodes(): FlowNode[] {
    return [...this.nodes];
  }
}

export class FlowBuilder {
  private readonly phases: Phase[] = [];
  private readonly phaseIds = new Set<string>();

  constructor(
    private readonly id: string,
    private readonly options: FlowOptions
  ) {
    if (!id.trim()) {
      throw new Error('Flow id must be a non-empty string.');
    }
  }

  phase(
    id: string,
    label: string,
    build: (seq: SequenceBuilder) => void,
    options?: PhaseOptions
  ): this {
    if (this.phaseIds.has(id)) {
      throw new Error(`Duplicate phase id "${id}" in flow "${this.id}".`);
    }
    this.phaseIds.add(id);

    const seq = new SequenceBuilder();
    build(seq);

    this.phases.push({
      id,
      label,
      ...(options?.color !== undefined ? { color: options.color } : {}),
      nodes: seq.toNodes(),
    });
    return this;
  }

  build(): FlowDefinition {
    return {
      id: this.id,
      title: this.options.title,
      ...(this.options.description !== undefined ? { description: this.options.description } : {}),
      phases: [...this.phases],
    };
  }
}

export function defineFlow(id: string, options: FlowOptions): FlowBuilder {
  return new FlowBuilder(id, options);
}
