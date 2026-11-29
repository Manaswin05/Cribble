/* ═══════════════════════════════════════════════════════════════════
   CanvasRenderer — High-DPI HTML5 Canvas Rendering & Hit-Testing Engine
   Supports shapes, rounded rects, text, images, freehand paths,
   shadows, rotation, selection handles, snap guides, PNG/SVG export.
   ═══════════════════════════════════════════════════════════════════ */
'use client';

import type { CanvasElement } from '@/types';
import { downloadBlob } from '@/lib/utils';

export type HandleId = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'rotate';

export interface SnapGuide {
  axis: 'x' | 'y';
  pos: number;
}

export interface RenderOptions {
  width: number;
  height: number;
  backgroundColor: string;
  elements: CanvasElement[];
  selectedIds: string[];
  hoveredId: string | null;
  showGrid: boolean;
  gridSize: number;
  snapGuides: SnapGuide[];
  marquee?: { x: number; y: number; w: number; h: number } | null;
  draftPath?: { points: { x: number; y: number }[]; stroke: string; strokeWidth: number } | null;
  includeOverlays?: boolean;
}

// Persistent image cache so canvas redraws never flicker
const imageCache = new Map<string, HTMLImageElement>();

export function getCachedImage(src: string, onLoad?: () => void): HTMLImageElement | null {
  if (!src) return null;
  const cached = imageCache.get(src);
  if (cached) return cached.complete && cached.naturalWidth > 0 ? cached : null;

  const img = new Image();
  if (!src.startsWith('data:') && !src.startsWith('blob:')) {
    img.crossOrigin = 'anonymous';
  }
  img.onload = () => {
    onLoad?.();
  };
  img.src = src;
  imageCache.set(src, img);
  return null;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(Math.max(0, r), Math.min(w, h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawElement(ctx: CanvasRenderingContext2D, el: CanvasElement, onImageLoad?: () => void) {
  if (!el.visible) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, el.opacity));

  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  ctx.translate(cx, cy);
  ctx.rotate((el.rotation * Math.PI) / 180);
  ctx.translate(-el.width / 2, -el.height / 2);

  if (el.shadow && el.shadow.blur > 0) {
    ctx.shadowColor = el.shadow.color;
    ctx.shadowBlur = el.shadow.blur;
    ctx.shadowOffsetX = el.shadow.offsetX;
    ctx.shadowOffsetY = el.shadow.offsetY;
  }

  const w = el.width;
  const h = el.height;

  switch (el.type) {
    case 'rect':
    case 'polygon': {
      drawRoundedRectPath(ctx, 0, 0, w, h, el.borderRadius || 0);
      if (el.fill && el.fill !== 'transparent') {
        ctx.fillStyle = el.fill;
        ctx.fill();
      }
      if (el.stroke && el.stroke !== 'transparent' && el.strokeWidth > 0) {
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = el.stroke;
        ctx.lineWidth = el.strokeWidth;
        ctx.stroke();
      }
      break;
    }

    case 'circle': {
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
      ctx.closePath();
      if (el.fill && el.fill !== 'transparent') {
        ctx.fillStyle = el.fill;
        ctx.fill();
      }
      if (el.stroke && el.stroke !== 'transparent' && el.strokeWidth > 0) {
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = el.stroke;
        ctx.lineWidth = el.strokeWidth;
        ctx.stroke();
      }
      break;
    }

    case 'triangle': {
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      if (el.fill && el.fill !== 'transparent') {
        ctx.fillStyle = el.fill;
        ctx.fill();
      }
      if (el.stroke && el.stroke !== 'transparent' && el.strokeWidth > 0) {
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = el.stroke;
        ctx.lineWidth = el.strokeWidth;
        ctx.stroke();
      }
      break;
    }

    case 'line': {
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.strokeStyle = el.stroke && el.stroke !== 'transparent' ? el.stroke : el.fill;
      ctx.lineWidth = Math.max(1, el.strokeWidth || 2);
      ctx.lineCap = 'round';
      ctx.stroke();
      break;
    }

    case 'path': {
      const pts = el.points || [];
      if (pts.length > 1) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x * w, pts[0].y * h);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i].x * w, pts[i].y * h);
        }
        ctx.strokeStyle = el.stroke && el.stroke !== 'transparent' ? el.stroke : el.fill;
        ctx.lineWidth = Math.max(1, el.strokeWidth || 3);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
      break;
    }

    case 'text': {
      const fontSize = el.fontSize || 24;
      const fontWeight = el.fontWeight || '400';
      const fontStyle = el.fontStyle === 'italic' ? 'italic' : 'normal';
      const fontFamily = el.fontFamily || 'Inter, sans-serif';
      ctx.font = `${fontStyle} ${fontWeight} ${fontSize}px ${fontFamily}`;
      ctx.fillStyle = el.fill || '#111827';
      ctx.textBaseline = 'top';

      const align = el.textAlign || 'left';
      ctx.textAlign = align;
      const textX = align === 'center' ? w / 2 : align === 'right' ? w : 0;

      const lines = (el.text || 'Text').split('\n');
      const lineHeight = fontSize * 1.25;
      lines.forEach((line, idx) => {
        const yPos = idx * lineHeight;
        ctx.fillText(line, textX, yPos, w);
        if (el.textDecoration === 'underline') {
          const metrics = ctx.measureText(line);
          const lineW = Math.min(w, metrics.width);
          const startX = align === 'center' ? w / 2 - lineW / 2 : align === 'right' ? w - lineW : 0;
          ctx.beginPath();
          ctx.moveTo(startX, yPos + fontSize + 2);
          ctx.lineTo(startX + lineW, yPos + fontSize + 2);
          ctx.strokeStyle = el.fill || '#111827';
          ctx.lineWidth = Math.max(1, fontSize / 16);
          ctx.stroke();
        }
      });
      break;
    }

    case 'image': {
      drawRoundedRectPath(ctx, 0, 0, w, h, el.borderRadius || 0);
      ctx.save();
      ctx.clip();
      const img = el.src ? getCachedImage(el.src, onImageLoad) : null;
      if (img) {
        ctx.drawImage(img, 0, 0, w, h);
      } else {
        ctx.fillStyle = '#F1F5F9';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#94A3B8';
        ctx.font = '500 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Image Placeholder', w / 2, h / 2);
      }
      ctx.restore();
      if (el.stroke && el.stroke !== 'transparent' && el.strokeWidth > 0) {
        drawRoundedRectPath(ctx, 0, 0, w, h, el.borderRadius || 0);
        ctx.strokeStyle = el.stroke;
        ctx.lineWidth = el.strokeWidth;
        ctx.stroke();
      }
      break;
    }
  }

  ctx.restore();
}

export function getElementHandles(el: CanvasElement): Record<HandleId, { x: number; y: number }> {
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  const rad = (el.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const rotatePt = (lx: number, ly: number) => ({
    x: cx + lx * cos - ly * sin,
    y: cy + lx * sin + ly * cos,
  });

  const hw = el.width / 2;
  const hh = el.height / 2;
  return {
    nw: rotatePt(-hw, -hh),
    n: rotatePt(0, -hh),
    ne: rotatePt(hw, -hh),
    e: rotatePt(hw, 0),
    se: rotatePt(hw, hh),
    s: rotatePt(0, hh),
    sw: rotatePt(-hw, hh),
    w: rotatePt(-hw, 0),
    rotate: rotatePt(0, -hh - 26),
  };
}

export function hitTestHandle(el: CanvasElement, px: number, py: number, tolerance = 8): HandleId | null {
  const handles = getElementHandles(el);
  for (const [id, pt] of Object.entries(handles) as [HandleId, { x: number; y: number }][]) {
    if (Math.hypot(px - pt.x, py - pt.y) <= tolerance) return id;
  }
  return null;
}

export function hitTestElement(el: CanvasElement, px: number, py: number): boolean {
  if (!el.visible) return false;
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  const rad = (-el.rotation * Math.PI) / 180;
  const dx = px - cx;
  const dy = py - cy;
  const lx = dx * Math.cos(rad) - dy * Math.sin(rad) + el.width / 2;
  const ly = dx * Math.sin(rad) + dy * Math.cos(rad) + el.height / 2;
  const pad = el.type === 'line' ? 8 : 2;
  if (el.type === 'circle') {
    const rx = Math.max(1, el.width / 2 + pad);
    const ry = Math.max(1, el.height / 2 + pad);
    const nx = (lx - el.width / 2) / rx;
    const ny = (ly - el.height / 2) / ry;
    return nx * nx + ny * ny <= 1;
  }
  return lx >= -pad && lx <= el.width + pad && ly >= -pad && ly <= el.height + pad;
}

export function renderScene(
  ctx: CanvasRenderingContext2D,
  opts: RenderOptions,
  onImageLoad?: () => void
) {
  const {
    width, height, backgroundColor, elements, selectedIds, hoveredId,
    showGrid, gridSize, snapGuides, marquee, draftPath, includeOverlays = true,
  } = opts;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = backgroundColor || '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  if (includeOverlays && showGrid && gridSize >= 4) {
    ctx.save();
    ctx.strokeStyle = 'rgba(108, 92, 231, 0.12)';
    ctx.lineWidth = 1;
    for (let x = gridSize; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
      ctx.stroke();
    }
    for (let y = gridSize; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const el of elements) {
    drawElement(ctx, el, onImageLoad);
  }

  // Live pencil stroke preview
  if (draftPath && draftPath.points.length > 1) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(draftPath.points[0].x, draftPath.points[0].y);
    for (let i = 1; i < draftPath.points.length; i++) {
      ctx.lineTo(draftPath.points[i].x, draftPath.points[i].y);
    }
    ctx.strokeStyle = draftPath.stroke;
    ctx.lineWidth = draftPath.strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }

  if (!includeOverlays) return;

  // Hover outline
  if (hoveredId && !selectedIds.includes(hoveredId)) {
    const hEl = elements.find(e => e.id === hoveredId);
    if (hEl && hEl.visible) {
      ctx.save();
      const cx = hEl.x + hEl.width / 2;
      const cy = hEl.y + hEl.height / 2;
      ctx.translate(cx, cy);
      ctx.rotate((hEl.rotation * Math.PI) / 180);
      ctx.strokeStyle = 'rgba(108, 92, 231, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(-hEl.width / 2, -hEl.height / 2, hEl.width, hEl.height);
      ctx.restore();
    }
  }

  // Selection boxes & handles
  for (const id of selectedIds) {
    const el = elements.find(e => e.id === id);
    if (!el) continue;

    ctx.save();
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    ctx.translate(cx, cy);
    ctx.rotate((el.rotation * Math.PI) / 180);
    ctx.strokeStyle = el.locked ? '#F59E0B' : '#6C5CE7';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-el.width / 2, -el.height / 2, el.width, el.height);

    // Rotation stem
    if (selectedIds.length === 1 && !el.locked) {
      ctx.beginPath();
      ctx.moveTo(0, -el.height / 2);
      ctx.lineTo(0, -el.height / 2 - 22);
      ctx.strokeStyle = '#6C5CE7';
      ctx.stroke();
    }
    ctx.restore();

    if (selectedIds.length === 1 && !el.locked) {
      const handles = getElementHandles(el);
      for (const [hId, pt] of Object.entries(handles) as [HandleId, { x: number; y: number }][]) {
        ctx.save();
        ctx.beginPath();
        if (hId === 'rotate') {
          ctx.arc(pt.x, pt.y, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = '#6C5CE7';
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else {
          ctx.rect(pt.x - 4.5, pt.y - 4.5, 9, 9);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.strokeStyle = '#6C5CE7';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  // Alignment snap guides
  if (snapGuides.length > 0) {
    ctx.save();
    ctx.strokeStyle = '#EC4899';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    for (const g of snapGuides) {
      ctx.beginPath();
      if (g.axis === 'x') {
        ctx.moveTo(g.pos, 0);
        ctx.lineTo(g.pos, height);
      } else {
        ctx.moveTo(0, g.pos);
        ctx.lineTo(width, g.pos);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Marquee selection box
  if (marquee) {
    ctx.save();
    ctx.fillStyle = 'rgba(108, 92, 231, 0.1)';
    ctx.strokeStyle = '#6C5CE7';
    ctx.lineWidth = 1;
    ctx.fillRect(marquee.x, marquee.y, marquee.w, marquee.h);
    ctx.strokeRect(marquee.x, marquee.y, marquee.w, marquee.h);
    ctx.restore();
  }
}

export function renderToOffscreenCanvas(
  width: number,
  height: number,
  backgroundColor: string,
  elements: CanvasElement[]
): HTMLCanvasElement {
  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  const ctx = offscreen.getContext('2d');
  if (ctx) {
    renderScene(ctx, {
      width,
      height,
      backgroundColor,
      elements,
      selectedIds: [],
      hoveredId: null,
      showGrid: false,
      gridSize: 20,
      snapGuides: [],
      includeOverlays: false,
    });
  }
  return offscreen;
}

export function exportCanvasImage(
  width: number,
  height: number,
  backgroundColor: string,
  elements: CanvasElement[],
  format: 'png' | 'jpeg',
  filename = 'cribble-design'
) {
  const offscreen = renderToOffscreenCanvas(width, height, backgroundColor, elements);
  offscreen.toBlob((blob) => {
    if (blob) downloadBlob(blob, `${filename}.${format}`);
  }, format === 'jpeg' ? 'image/jpeg' : 'image/png', 0.95);
}

export function exportCanvasSVG(
  width: number,
  height: number,
  backgroundColor: string,
  elements: CanvasElement[],
  filename = 'cribble-design'
) {
  const esc = (str: string) =>
    str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const shapes = elements.filter(e => e.visible).map(el => {
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    const tf = `translate(${cx} ${cy}) rotate(${el.rotation}) translate(${-el.width / 2} ${-el.height / 2})`;
    const common = `opacity="${el.opacity}" transform="${tf}"`;
    if (el.type === 'circle') {
      return `<ellipse cx="${el.width / 2}" cy="${el.height / 2}" rx="${el.width / 2}" ry="${el.height / 2}" fill="${el.fill}" stroke="${el.stroke}" stroke-width="${el.strokeWidth}" ${common} />`;
    }
    if (el.type === 'triangle') {
      return `<polygon points="${el.width / 2},0 ${el.width},${el.height} 0,${el.height}" fill="${el.fill}" stroke="${el.stroke}" stroke-width="${el.strokeWidth}" ${common} />`;
    }
    if (el.type === 'text') {
      return `<text x="0" y="${el.fontSize || 24}" fill="${el.fill}" font-family="${esc(el.fontFamily || 'Inter')}" font-size="${el.fontSize || 24}" font-weight="${el.fontWeight || '400'}" ${common}>${esc(el.text || '')}</text>`;
    }
    if (el.type === 'line') {
      return `<line x1="0" y1="${el.height / 2}" x2="${el.width}" y2="${el.height / 2}" stroke="${el.stroke || el.fill}" stroke-width="${el.strokeWidth || 2}" ${common} />`;
    }
    return `<rect x="0" y="0" width="${el.width}" height="${el.height}" rx="${el.borderRadius}" fill="${el.fill}" stroke="${el.stroke}" stroke-width="${el.strokeWidth}" ${common} />`;
  });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="100%" height="100%" fill="${backgroundColor}" />
  ${shapes.join('\n  ')}
</svg>`;
  downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), `${filename}.svg`);
}
