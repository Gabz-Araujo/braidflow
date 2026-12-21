# Braidflow

**Braidflow** is a zero-dependency TypeScript library for visualizing long, complex flows without exploding into hundreds of boxes and spaghetti wires.

## The Problem

Traditional node-based flow libraries treat every step as an equal-weight box on a flat 2D graph. Once a workflow grows beyond 30–40 steps with conditionals, retries, parallel fan-outs, and error fallbacks, the diagram collapses into unreadable visual noise.

## The Idea

Instead of rendering raw `{ nodes, edges }` graphs, Braidflow models **semantic flow structure** and renders it on a pure **Canvas 2D** surface using four unified principles:

1. **Braided Transit Geometry** — Linear sequences become continuous transit tracks with compact stations instead of oversized boxes. Branches and parallel paths split smoothly into parallel tracks and braid back into the main spine. Cold paths (errors, retries, dead-letter queues) stay visually quiet until inspected.
2. **Semantic Zoom (LOD)** — The visual representation adapts to zoom scale rather than merely shrinking boxes. At macro zoom, only high-level phases are shown; zooming in progressively reveals tracks, branches, and individual step details.
3. **Structural Folding Capsules** — Long chains, parallel groups, and conditional switch-tracks automatically fold into compact interactive capsules that users can expand or collapse on demand.
4. **Living Flow Pulses** — Optional lightweight particle pulses travel along tracks to convey execution rhythm, traffic weight, or live telemetry at 60fps.

## Workspace Structure

```text
braidflow/
├── packages/
│   ├── core/       # @braidflow/core — Semantic Flow IR and fluent TypeScript builder
│   └── canvas/     # @braidflow/canvas — Pure Canvas 2D layout & viewport renderer
└── playground/     # Minimal Vite playground for live visual iteration
```

## Getting Started

```bash
pnpm install
pnpm test
pnpm typecheck
pnpm dev
```

## Current Status (`v0.1.0`)

This repository contains the initial baseline foundation:

- Semantic Flow IR types and a minimal `defineFlow()` builder in `@braidflow/core`.
- A basic Canvas 2D viewport with HiDPI support, pan/zoom camera, and a simple horizontal spine layout in `@braidflow/canvas`.
- A minimal Vite playground displaying a sample multi-phase flow.
