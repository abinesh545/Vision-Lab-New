/**
 * Playground processing pipeline: a list of operations applied in order.
 * Pure & canvas-free so it runs in the Web Worker and in unit tests.
 */
import { toGray, type Luma } from './color';
import { findBlobs, type Blob } from './contours';
import { canny, gaussianBlur, medianBlur, sobelImage } from './filters';
import { crop, resize, type ResizeMethod } from './geometry';
import { morphology, type KernelShape, type MorphOp } from './morphology';
import { adaptiveThreshold, otsuOf, threshold } from './threshold';
import { createImg, type Img } from './types';

export type Op =
  | { id: string; kind: 'grayscale' }
  | { id: string; kind: 'threshold'; mode: 'manual' | 'otsu'; value: number; invert: boolean }
  | { id: string; kind: 'adaptive'; method: 'mean' | 'gaussian'; block: number; C: number; invert: boolean }
  | { id: string; kind: 'gaussian'; sigma: number }
  | { id: string; kind: 'median'; k: number }
  | { id: string; kind: 'sobel' }
  | { id: string; kind: 'canny'; low: number; high: number; sigma: number }
  | { id: string; kind: 'morph'; op: MorphOp; size: number; shape: KernelShape }
  | { id: string; kind: 'contours'; connectivity: 4 | 8; minArea: number; showBoxes: boolean; showCentroids: boolean }
  | { id: string; kind: 'crop'; x: number; y: number; w: number; h: number }
  | { id: string; kind: 'resize'; method: ResizeMethod; width: number; height: number; keepAspect: boolean }
  | { id: string; kind: 'invert' };

export type OpKind = Op['kind'];

export const OP_LABELS: Record<OpKind, string> = {
  grayscale: 'Grayscale',
  threshold: 'Threshold (manual / Otsu)',
  adaptive: 'Adaptive threshold',
  gaussian: 'Gaussian blur',
  median: 'Median blur',
  sobel: 'Sobel magnitude',
  canny: 'Canny edges',
  morph: 'Morphology',
  contours: 'Contours / blobs',
  crop: 'Crop ROI',
  resize: 'Resize',
  invert: 'Invert',
};

let seq = 0;
export function newOp(kind: OpKind, ctx: { width: number; height: number } = { width: 640, height: 480 }): Op {
  const id = `op${Date.now().toString(36)}${(seq++).toString(36)}`;
  switch (kind) {
    case 'grayscale':
      return { id, kind };
    case 'threshold':
      return { id, kind, mode: 'otsu', value: 128, invert: false };
    case 'adaptive':
      return { id, kind, method: 'mean', block: 15, C: 5, invert: false };
    case 'gaussian':
      return { id, kind, sigma: 1.5 };
    case 'median':
      return { id, kind, k: 5 };
    case 'sobel':
      return { id, kind };
    case 'canny':
      return { id, kind, low: 50, high: 120, sigma: 1.4 };
    case 'morph':
      return { id, kind, op: 'open', size: 3, shape: 'rect' };
    case 'contours':
      return { id, kind, connectivity: 8, minArea: 10, showBoxes: true, showCentroids: true };
    case 'crop':
      return { id, kind, x: Math.round(ctx.width / 4), y: Math.round(ctx.height / 4), w: Math.round(ctx.width / 2), h: Math.round(ctx.height / 2) };
    case 'resize':
      return { id, kind, method: 'bilinear', width: Math.max(1, Math.round(ctx.width / 2)), height: Math.max(1, Math.round(ctx.height / 2)), keepAspect: true };
    case 'invert':
      return { id, kind };
  }
}

export interface BlobSummary {
  label: number;
  area: number;
  perimeter: number;
  bbox: { x: number; y: number; w: number; h: number };
  centroid: { x: number; y: number };
  contourPoints: number;
}

export interface OpInfo {
  id: string;
  /** Human-readable result of the step, e.g. "Otsu threshold = 117". */
  text: string;
  width: number;
  height: number;
  ms: number;
  blobs?: BlobSummary[];
  threshold?: number;
}

/** Image is binary (only 0 / 255)? */
function isBinary(gray: Img): boolean {
  for (let i = 0; i < gray.data.length; i++) if (gray.data[i] !== 0 && gray.data[i] !== 255) return false;
  return true;
}

const PALETTE: [number, number, number][] = [
  [255, 99, 71], [60, 179, 113], [65, 105, 225], [255, 215, 0], [238, 130, 238],
  [0, 206, 209], [255, 140, 0], [154, 205, 50], [221, 160, 221], [100, 149, 237],
];

/** Render contours / boxes / centroids over a dimmed copy of the binary image. */
export function renderBlobs(binary: Img, blobs: Blob[], showBoxes: boolean, showCentroids: boolean): Img {
  const { width: w, height: h } = binary;
  const out = createImg(w, h, 3);
  for (let i = 0; i < w * h; i++) {
    const v = binary.data[i] ? 70 : 0;
    out.data[3 * i] = v;
    out.data[3 * i + 1] = v;
    out.data[3 * i + 2] = v;
  }
  const put = (x: number, y: number, c: [number, number, number]) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const o = 3 * (y * w + x);
    out.data[o] = c[0];
    out.data[o + 1] = c[1];
    out.data[o + 2] = c[2];
  };
  blobs.forEach((b, k) => {
    const col = PALETTE[k % PALETTE.length];
    if (showBoxes) {
      const { x, y, w: bw, h: bh } = b.bbox;
      const box: [number, number, number] = [255, 255, 255];
      for (let i = x - 1; i <= x + bw; i++) {
        put(i, y - 1, box);
        put(i, y + bh, box);
      }
      for (let j = y - 1; j <= y + bh; j++) {
        put(x - 1, j, box);
        put(x + bw, j, box);
      }
    }
    for (const [x, y] of b.contour) put(x, y, col);
    if (showCentroids) {
      const cx = Math.round(b.centroid.x), cy = Math.round(b.centroid.y);
      for (let d = -3; d <= 3; d++) {
        put(cx + d, cy, [255, 255, 255]);
        put(cx, cy + d, [255, 255, 255]);
      }
    }
  });
  return out;
}

function invert(img: Img): Img {
  const out = createImg(img.width, img.height, img.channels);
  for (let i = 0; i < img.data.length; i++) out.data[i] = 255 - img.data[i];
  return out;
}

/** Apply one operation. Ops needing a gray input convert with the selected luma weights. */
export function applyOp(img: Img, op: Op, luma: Luma): { img: Img; text: string; extra?: Partial<OpInfo> } {
  const gray = () => (img.channels === 1 ? img : toGray(img, luma));
  switch (op.kind) {
    case 'grayscale':
      return { img: toGray(img, luma), text: `Gray = ${luma === 'bt601' ? '0.299R + 0.587G + 0.114B (BT.601)' : '0.2126R + 0.7152G + 0.0722B (BT.709)'}` };
    case 'invert':
      return { img: invert(img), text: 'v → 255 − v' };
    case 'threshold': {
      const g = gray();
      const t = op.mode === 'otsu' ? otsuOf(g) : op.value;
      const out = threshold(g, t, op.invert);
      let fg = 0;
      for (let i = 0; i < out.data.length; i++) if (out.data[i]) fg++;
      return {
        img: out,
        text: `${op.mode === 'otsu' ? 'Otsu' : 'Manual'} threshold T = ${t} (pixel > T → ${op.invert ? 0 : 255}); foreground ${((100 * fg) / out.data.length).toFixed(1)} %`,
        extra: { threshold: t },
      };
    }
    case 'adaptive': {
      const b = Math.max(3, op.block | 1);
      return { img: adaptiveThreshold(gray(), b, op.C, op.method, op.invert), text: `${op.method === 'mean' ? 'Mean' : 'Gaussian'} adaptive, block ${b}×${b}, C = ${op.C}` };
    }
    case 'gaussian': {
      const r = Math.max(1, Math.ceil(3 * op.sigma));
      return { img: gaussianBlur(img, op.sigma), text: `σ = ${op.sigma}, separable kernel ${2 * r + 1} taps (radius ⌈3σ⌉)` };
    }
    case 'median': {
      const k = Math.max(1, op.k | 1);
      return { img: medianBlur(img, k), text: `${k}×${k} median (sliding histogram)` };
    }
    case 'sobel':
      return { img: sobelImage(gray()), text: 'Magnitude √(Gx² + Gy²) / 4, clipped to 255' };
    case 'canny': {
      const r = canny(gray(), op.low, op.high, op.sigma);
      return { img: r.edges, text: `σ = ${op.sigma}, low ${op.low}, high ${op.high}: ${r.edgeCount} edge pixels` };
    }
    case 'morph': {
      const k = Math.max(1, op.size | 1);
      return { img: morphology(gray(), op.op, k, op.shape), text: `${op.op} with ${k}×${k} ${op.shape} element` };
    }
    case 'contours': {
      let g = gray();
      let note = 'input already binary';
      if (!isBinary(g)) {
        const t = otsuOf(g);
        g = threshold(g, t);
        note = `input not binary → Otsu T = ${t} applied first`;
      }
      const { blobs, totalComponents } = findBlobs(g, op.connectivity, op.minArea);
      blobs.sort((a, b) => b.area - a.area);
      const summary: BlobSummary[] = blobs.map((b) => ({
        label: b.label,
        area: b.area,
        perimeter: b.perimeter,
        bbox: b.bbox,
        centroid: b.centroid,
        contourPoints: b.contour.length,
      }));
      return {
        img: renderBlobs(g, blobs, op.showBoxes, op.showCentroids),
        text: `${blobs.length} blobs with area ≥ ${op.minArea} px (${totalComponents} components, ${op.connectivity}-connectivity; ${note})`,
        extra: { blobs: summary },
      };
    }
    case 'crop': {
      const out = crop(img, op);
      return { img: out, text: `ROI ${out.width}×${out.height} at (${Math.max(0, Math.round(op.x))}, ${Math.max(0, Math.round(op.y))})` };
    }
    case 'resize': {
      let W = Math.max(1, Math.round(op.width));
      let H = Math.max(1, Math.round(op.height));
      if (op.keepAspect) H = Math.max(1, Math.round((W * img.height) / img.width));
      W = Math.min(W, 8192);
      H = Math.min(H, 8192);
      return { img: resize(img, W, H, op.method), text: `${img.width}×${img.height} → ${W}×${H} (${op.method})` };
    }
  }
}

export interface PipelineResult {
  img: Img;
  infos: OpInfo[];
}

export function runPipeline(src: Img, ops: Op[], luma: Luma, now: () => number = () => Date.now()): PipelineResult {
  let img = src;
  const infos: OpInfo[] = [];
  for (const op of ops) {
    const t0 = now();
    const r = applyOp(img, op, luma);
    img = r.img;
    infos.push({ id: op.id, text: r.text, width: img.width, height: img.height, ms: now() - t0, ...r.extra });
  }
  return { img, infos };
}
