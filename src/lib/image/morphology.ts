import { createImg, type Img } from './types';

export type KernelShape = 'rect' | 'cross' | 'ellipse';
export type MorphOp = 'erode' | 'dilate' | 'open' | 'close';

/** Structuring element as a list of (dx, dy) offsets around the anchor (centre). */
export function structuringElement(size: number, shape: KernelShape): [number, number][] {
  const k = Math.max(1, size | 1);
  const r = k >> 1;
  const offs: [number, number][] = [];
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (shape === 'cross' && dx !== 0 && dy !== 0) continue;
      if (shape === 'ellipse' && r > 0 && (dx * dx) / (r * r) + (dy * dy) / (r * r) > 1.0001) continue;
      offs.push([dx, dy]);
    }
  }
  return offs;
}

/**
 * Gray-level erosion (min) / dilation (max) over the structuring element.
 * Out-of-image neighbours are ignored (equivalent to ±∞ border), as in OpenCV.
 */
function minMax(img: Img, se: [number, number][], isMax: boolean): Img {
  const { width: w, height: h } = img;
  const out = createImg(w, h, 1);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let v = isMax ? 0 : 255;
      for (const [dx, dy] of se) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const p = img.data[ny * w + nx];
        if (isMax ? p > v : p < v) v = p;
      }
      out.data[y * w + x] = v;
    }
  }
  return out;
}

/** A rectangular element is separable: a row pass followed by a column pass gives the identical result, faster. */
function minMaxRect(img: Img, size: number, isMax: boolean): Img {
  const r = Math.max(1, size | 1) >> 1;
  const row: [number, number][] = [];
  const col: [number, number][] = [];
  for (let d = -r; d <= r; d++) {
    row.push([d, 0]);
    col.push([0, d]);
  }
  return minMax(minMax(img, row, isMax), col, isMax);
}

export const erode = (gray: Img, size: number, shape: KernelShape = 'rect') =>
  shape === 'rect' ? minMaxRect(gray, size, false) : minMax(gray, structuringElement(size, shape), false);
export const dilate = (gray: Img, size: number, shape: KernelShape = 'rect') =>
  shape === 'rect' ? minMaxRect(gray, size, true) : minMax(gray, structuringElement(size, shape), true);

export function morphology(gray: Img, op: MorphOp, size: number, shape: KernelShape = 'rect'): Img {
  switch (op) {
    case 'erode':
      return erode(gray, size, shape);
    case 'dilate':
      return dilate(gray, size, shape);
    case 'open':
      return dilate(erode(gray, size, shape), size, shape);
    case 'close':
      return erode(dilate(gray, size, shape), size, shape);
  }
}
