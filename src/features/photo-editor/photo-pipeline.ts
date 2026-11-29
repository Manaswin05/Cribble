/* ═══════════════════════════════════════════════════════════════════
   photo-pipeline.ts — Canvas Pixel & Geometry Pipeline for Photo Editor
   Handles filters, temperature, vignette, sharpen, crop, rotate, flip,
   border radius, and vector/brush annotations for real PNG/JPG export.
   ═══════════════════════════════════════════════════════════════════ */
import type { CropRegion, PhotoFilters } from '@/types';

export interface PhotoAnnotation {
  id: string;
  type: 'text' | 'brush';
  x: number;
  y: number;
  text?: string;
  color: string;
  size: number;
  points?: { x: number; y: number }[];
}

export interface PhotoRenderConfig {
  filters: PhotoFilters;
  rotation: number;
  flipH: boolean;
  flipV: boolean;
  borderRadius: number;
  crop?: CropRegion | null;
  annotations?: PhotoAnnotation[];
}

export function buildCssFilter(f: PhotoFilters): string {
  return [
    `brightness(${f.brightness}%)`,
    `contrast(${f.contrast}%)`,
    `saturate(${f.saturation}%)`,
    `hue-rotate(${f.hue}deg)`,
    `blur(${f.blur}px)`,
    `grayscale(${f.grayscale}%)`,
    `sepia(${f.sepia}%)`,
    `invert(${f.invert}%)`,
  ].join(' ');
}

/** Creates an instant procedural demo studio photograph as a Data URL. */
export function createDemoPhotoDataUrl(): string {
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 853;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  // Sunset mountain studio landscape
  const sky = ctx.createLinearGradient(0, 0, 0, c.height * 0.68);
  sky.addColorStop(0, '#1B1464');
  sky.addColorStop(0.45, '#6C5CE7');
  sky.addColorStop(0.78, '#FD79A8');
  sky.addColorStop(1, '#FDCB6E');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, c.width, c.height);

  // Sun disc
  const sun = ctx.createRadialGradient(840, 320, 15, 840, 320, 210);
  sun.addColorStop(0, '#FFFBEB');
  sun.addColorStop(0.35, 'rgba(253,203,110,0.9)');
  sun.addColorStop(1, 'rgba(253,121,168,0)');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(840, 320, 210, 0, Math.PI * 2);
  ctx.fill();

  // Mountain layers
  const drawRange = (baseY: number, color: string, peaks: number[]) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, c.height);
    ctx.lineTo(0, baseY);
    const step = c.width / (peaks.length - 1);
    peaks.forEach((h, i) => ctx.lineTo(i * step, baseY - h));
    ctx.lineTo(c.width, c.height);
    ctx.closePath();
    ctx.fill();
  };

  drawRange(540, '#3B2C68', [40, 160, 95, 220, 130, 190, 80, 140]);
  drawRange(650, '#231942', [80, 140, 210, 110, 175, 240, 120, 95]);
  drawRange(760, '#110E24', [60, 110, 70, 140, 90, 120, 150, 75]);

  // Water reflection shimmer
  const water = ctx.createLinearGradient(0, 740, 0, c.height);
  water.addColorStop(0, 'rgba(108,92,231,0.35)');
  water.addColorStop(1, '#0A0914');
  ctx.fillStyle = water;
  ctx.fillRect(0, 740, c.width, c.height - 740);

  return c.toDataURL('image/png');
}

export function renderProcessedPhoto(
  img: HTMLImageElement,
  config: PhotoRenderConfig
): HTMLCanvasElement {
  const { filters, rotation, flipH, flipV, borderRadius, crop, annotations = [] } = config;

  const sx = crop ? Math.max(0, Math.round(crop.x * img.naturalWidth)) : 0;
  const sy = crop ? Math.max(0, Math.round(crop.y * img.naturalHeight)) : 0;
  const sw = crop ? Math.max(10, Math.round(crop.width * img.naturalWidth)) : img.naturalWidth;
  const sh = crop ? Math.max(10, Math.round(crop.height * img.naturalHeight)) : img.naturalHeight;

  const swap = Math.abs(rotation % 180) === 90;
  const outW = swap ? sh : sw;
  const outH = swap ? sw : sh;

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.save();
  if (borderRadius > 0) {
    const r = Math.min(borderRadius, Math.min(outW, outH) / 2);
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(outW - r, 0);
    ctx.quadraticCurveTo(outW, 0, outW, r);
    ctx.lineTo(outW, outH - r);
    ctx.quadraticCurveTo(outW, outH, outW - r, outH);
    ctx.lineTo(r, outH);
    ctx.quadraticCurveTo(0, outH, 0, outH - r);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.closePath();
    ctx.clip();
  }

  ctx.filter = buildCssFilter(filters);
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
  ctx.drawImage(img, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
  ctx.restore();

  // Temperature color overlay
  if (filters.temperature !== 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    const alpha = Math.min(0.45, Math.abs(filters.temperature) / 160);
    ctx.fillStyle = filters.temperature > 0
      ? `rgba(255, 165, 60, ${alpha})`
      : `rgba(70, 155, 255, ${alpha})`;
    ctx.fillRect(0, 0, outW, outH);
    ctx.restore();
  }

  // Vignette radial gradient
  if (filters.vignette > 0) {
    ctx.save();
    const grad = ctx.createRadialGradient(
      outW / 2, outH / 2, Math.min(outW, outH) * 0.25,
      outW / 2, outH / 2, Math.max(outW, outH) * 0.72
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.85, filters.vignette / 100)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, outW, outH);
    ctx.restore();
  }

  // Annotations (text + brush strokes in normalized [0..1] coords)
  for (const ann of annotations) {
    ctx.save();
    if (ann.type === 'text' && ann.text) {
      ctx.font = `700 ${Math.round(ann.size * (outW / 800))}px Inter, sans-serif`;
      ctx.fillStyle = ann.color;
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 8;
      ctx.fillText(ann.text, ann.x * outW, ann.y * outH);
    } else if (ann.type === 'brush' && ann.points && ann.points.length > 1) {
      ctx.beginPath();
      ctx.moveTo(ann.points[0].x * outW, ann.points[0].y * outH);
      for (let i = 1; i < ann.points.length; i++) {
        ctx.lineTo(ann.points[i].x * outW, ann.points[i].y * outH);
      }
      ctx.strokeStyle = ann.color;
      ctx.lineWidth = Math.max(2, ann.size * (outW / 800));
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    ctx.restore();
  }

  return canvas;
}
