import type { FlowDefinition } from '@braidflow/core';
import { computeBasicSpineLayout } from './layout.js';
import type { BasicSpineLayout } from './layout.js';

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

export interface ViewportOptions {
  flow: FlowDefinition;
  minZoom?: number;
  maxZoom?: number;
  onCameraChange?: (camera: Readonly<CameraState>) => void;
}

export interface BraidflowViewport {
  setFlow(flow: FlowDefinition): void;
  fitToView(padding?: number): void;
  getCamera(): Readonly<CameraState>;
  render(): void;
  destroy(): void;
}

const DEFAULT_MIN_ZOOM = 0.2;
const DEFAULT_MAX_ZOOM = 3.0;

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

export function createViewport(
  container: HTMLElement,
  options: ViewportOptions
): BraidflowViewport {
  const minZoom = options.minZoom ?? DEFAULT_MIN_ZOOM;
  const maxZoom = options.maxZoom ?? DEFAULT_MAX_ZOOM;

  const canvas = document.createElement('canvas');
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  canvas.style.cursor = 'grab';
  container.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to acquire 2D rendering context.');
  }

  let layout: BasicSpineLayout = computeBasicSpineLayout(options.flow);
  const camera: CameraState = { x: 0, y: 0, zoom: 1 };

  let cssWidth = Math.max(1, container.clientWidth);
  let cssHeight = Math.max(1, container.clientHeight);
  let isPanning = false;
  let lastPointerX = 0;
  let lastPointerY = 0;

  const syncCanvasSize = (): void => {
    const dpr = window.devicePixelRatio || 1;
    cssWidth = Math.max(1, container.clientWidth);
    cssHeight = Math.max(1, container.clientHeight);
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const notifyCamera = (): void => {
    options.onCameraChange?.({ ...camera });
  };

  const renderGrid = (): void => {
    const spacing = 36 * camera.zoom;
    if (spacing < 10) return;

    const offsetX = ((camera.x % spacing) + spacing) % spacing;
    const offsetY = ((camera.y % spacing) + spacing) % spacing;

    ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
    for (let x = offsetX; x < cssWidth; x += spacing) {
      for (let y = offsetY; y < cssHeight; y += spacing) {
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }
  };

  const render = (): void => {
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Background
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    renderGrid();

    // World space transform
    ctx.save();
    ctx.translate(camera.x, camera.y);
    ctx.scale(camera.zoom, camera.zoom);

    // Connector rails between phases
    for (let i = 0; i < layout.phases.length - 1; i += 1) {
      const current = layout.phases[i];
      const next = layout.phases[i + 1];
      if (!current || !next) continue;

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(current.endX, current.y);
      ctx.lineTo(next.startX, next.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Phase tracks & labels
    for (const phase of layout.phases) {
      const width = phase.endX - phase.startX;

      // Subtle phase backdrop capsule
      drawRoundedRect(ctx, phase.startX, phase.y - 54, width, 108, 16);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fill();
      ctx.strokeStyle = `${phase.color}44`;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Main transit rail inside phase
      ctx.strokeStyle = phase.color;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(phase.startX + 18, phase.y);
      ctx.lineTo(phase.endX - 18, phase.y);
      ctx.stroke();

      // Phase title above band
      ctx.fillStyle = phase.color;
      ctx.font = '600 12px ui-sans-serif, system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(phase.label.toUpperCase(), phase.startX + 12, phase.y - 62);

      ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
      ctx.font = '500 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${phase.stepCount} steps`, phase.endX - 12, phase.y - 62);
    }

    // Transit stations
    for (const station of layout.stations) {
      const isCompound = station.kind !== 'step' && station.kind !== 'terminate';
      const radius = isCompound ? 10 : 7;

      // Station halo
      ctx.beginPath();
      ctx.arc(station.x, station.y, radius + 4, 0, Math.PI * 2);
      ctx.fillStyle = `${station.color}28`;
      ctx.fill();

      // Station core
      ctx.beginPath();
      ctx.arc(station.x, station.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#0b1120';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = station.color;
      ctx.stroke();

      // Station label below rail
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '500 12px ui-sans-serif, system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(station.label, station.x, station.y + 18);

      // Optional badge above rail
      if (station.badge) {
        ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        const textWidth = ctx.measureText(station.badge).width;
        const pillW = textWidth + 12;
        const pillH = 18;
        drawRoundedRect(ctx, station.x - pillW / 2, station.y - 34, pillW, pillH, 9);
        ctx.fillStyle = `${station.color}24`;
        ctx.fill();
        ctx.strokeStyle = `${station.color}88`;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = station.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(station.badge, station.x, station.y - 25);
      }
    }

    ctx.restore();
  };

  const fitToView = (padding = 72): void => {
    const { bounds } = layout;
    const availW = Math.max(1, cssWidth - padding * 2);
    const availH = Math.max(1, cssHeight - padding * 2);
    const scaleX = availW / bounds.width;
    const scaleY = availH / bounds.height;
    const nextZoom = Math.min(maxZoom, Math.max(minZoom, Math.min(scaleX, scaleY, 1.15)));

    camera.zoom = nextZoom;
    const centerX = (bounds.minX + bounds.maxX) / 2;
    const centerY = (bounds.minY + bounds.maxY) / 2;
    camera.x = cssWidth / 2 - centerX * camera.zoom;
    camera.y = cssHeight / 2 - centerY * camera.zoom;

    notifyCamera();
    render();
  };

  const onPointerDown = (event: PointerEvent): void => {
    isPanning = true;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = 'grabbing';
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (!isPanning) return;
    const dx = event.clientX - lastPointerX;
    const dy = event.clientY - lastPointerY;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    camera.x += dx;
    camera.y += dy;
    notifyCamera();
    render();
  };

  const onPointerUp = (event: PointerEvent): void => {
    if (!isPanning) return;
    isPanning = false;
    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
    canvas.style.cursor = 'grab';
  };

  const onWheel = (event: WheelEvent): void => {
    event.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const pointerX = event.clientX - rect.left;
    const pointerY = event.clientY - rect.top;

    const worldX = (pointerX - camera.x) / camera.zoom;
    const worldY = (pointerY - camera.y) / camera.zoom;

    const zoomFactor = Math.exp(-event.deltaY * 0.0015);
    const nextZoom = Math.min(maxZoom, Math.max(minZoom, camera.zoom * zoomFactor));

    camera.zoom = nextZoom;
    camera.x = pointerX - worldX * camera.zoom;
    camera.y = pointerY - worldY * camera.zoom;

    notifyCamera();
    render();
  };

  const resizeObserver = new ResizeObserver(() => {
    syncCanvasSize();
    render();
  });

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  resizeObserver.observe(container);

  syncCanvasSize();
  fitToView();

  return {
    setFlow(flow: FlowDefinition): void {
      layout = computeBasicSpineLayout(flow);
      fitToView();
    },
    fitToView,
    getCamera(): Readonly<CameraState> {
      return { ...camera };
    },
    render,
    destroy(): void {
      resizeObserver.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.remove();
    },
  };
}
