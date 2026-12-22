import type { Img } from './types';

export interface Labels {
  labels: Int32Array;
  count: number;
}

/**
 * Connected-component labelling of a binary mask (non-zero = foreground)
 * using iterative flood fill. Labels are 1…count in raster order of each
 * component's first pixel; background = 0.
 */
export function connectedComponents(mask: ArrayLike<number>, w: number, h: number, connectivity: 4 | 8 = 8): Labels {
  const labels = new Int32Array(w * h);
  let count = 0;
  const stack: number[] = [];
  const n8 = connectivity === 8;
  for (let i = 0; i < w * h; i++) {
    if (!mask[i] || labels[i]) continue;
    count++;
    labels[i] = count;
    stack.push(i);
    while (stack.length) {
      const p = stack.pop()!;
      const x = p % w;
      const y = (p - x) / w;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if ((dx === 0 && dy === 0) || (!n8 && dx !== 0 && dy !== 0)) continue;
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const q = ny * w + nx;
          if (mask[q] && !labels[q]) {
            labels[q] = count;
            stack.push(q);
          }
        }
      }
    }
  }
  return { labels, count };
}

/** Clockwise directions in image coordinates (y down): E, SE, S, SW, W, NW, N, NE. */
export const DIRS8: [number, number][] = [
  [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1],
];

/**
 * Moore-neighbour outer-border tracing of the component with label `label`,
 * starting at its first pixel in raster order. Returns the closed list of
 * border pixel coordinates (start pixel not repeated) and the chain codes.
 */
export function traceBorder(labels: Int32Array, w: number, h: number, start: number, label: number): { points: [number, number][]; chain: number[] } {
  const sx = start % w;
  const sy = (start - sx) / w;
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && labels[y * w + x] === label;
  const points: [number, number][] = [[sx, sy]];
  const chain: number[] = [];
  const next = (x: number, y: number, from: number): number => {
    for (let k = 0; k < 8; k++) {
      const d = (from + k) % 8;
      if (inside(x + DIRS8[d][0], y + DIRS8[d][1])) return d;
    }
    return -1;
  };
  // The first raster pixel has background W, NW, N, NE, so start the clockwise search at NE.
  const firstDir = next(sx, sy, 7);
  if (firstDir < 0) return { points, chain };
  let x = sx, y = sy, d = firstDir;
  const limit = 4 * w * h + 8;
  for (let steps = 0; steps < limit; steps++) {
    x += DIRS8[d][0];
    y += DIRS8[d][1];
    chain.push(d);
    const nd = next(x, y, (d + 6) % 8);
    if (x === sx && y === sy && nd === firstDir) break;
    points.push([x, y]);
    d = nd;
  }
  return { points, chain };
}

export interface Blob {
  label: number;
  area: number;
  bbox: { x: number; y: number; w: number; h: number };
  centroid: { x: number; y: number };
  /** Outer border pixels (Moore tracing). */
  contour: [number, number][];
  /** Contour length from the chain code: 1 per axial step, √2 per diagonal step. */
  perimeter: number;
}

/** Labelling + per-component statistics + outer contour of each component. */
export function findBlobs(binary: Img, connectivity: 4 | 8 = 8, minArea = 0): { blobs: Blob[]; labels: Int32Array; totalComponents: number } {
  const { width: w, height: h } = binary;
  const { labels, count } = connectedComponents(binary.data, w, h, connectivity);
  const area = new Float64Array(count + 1);
  const sx = new Float64Array(count + 1);
  const sy = new Float64Array(count + 1);
  const minX = new Int32Array(count + 1).fill(w);
  const minY = new Int32Array(count + 1).fill(h);
  const maxX = new Int32Array(count + 1).fill(-1);
  const maxY = new Int32Array(count + 1).fill(-1);
  const first = new Int32Array(count + 1).fill(-1);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const l = labels[i];
      if (!l) continue;
      if (first[l] < 0) first[l] = i;
      area[l]++;
      sx[l] += x;
      sy[l] += y;
      if (x < minX[l]) minX[l] = x;
      if (x > maxX[l]) maxX[l] = x;
      if (y < minY[l]) minY[l] = y;
      if (y > maxY[l]) maxY[l] = y;
    }
  }
  const blobs: Blob[] = [];
  for (let l = 1; l <= count; l++) {
    if (area[l] < minArea) continue;
    const { points, chain } = traceBorder(labels, w, h, first[l], l);
    const perimeter = chain.reduce((s, d) => s + (d % 2 ? Math.SQRT2 : 1), 0);
    blobs.push({
      label: l,
      area: area[l],
      bbox: { x: minX[l], y: minY[l], w: maxX[l] - minX[l] + 1, h: maxY[l] - minY[l] + 1 },
      centroid: { x: sx[l] / area[l], y: sy[l] / area[l] },
      contour: points,
      perimeter,
    });
  }
  return { blobs, labels, totalComponents: count };
}
