import { clampIdx, createImg, type Img } from './types';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Clamp a rectangle to the image bounds (integers, at least 1×1). */
export function clampRect(r: Rect, width: number, height: number): Rect {
  const x = clampIdx(Math.round(r.x), width);
  const y = clampIdx(Math.round(r.y), height);
  const w = Math.max(1, Math.min(Math.round(r.w), width - x));
  const h = Math.max(1, Math.min(Math.round(r.h), height - y));
  return { x, y, w, h };
}

export function crop(img: Img, rect: Rect): Img {
  const r = clampRect(rect, img.width, img.height);
  const c = img.channels;
  const out = createImg(r.w, r.h, c);
  for (let y = 0; y < r.h; y++) {
    const src = ((r.y + y) * img.width + r.x) * c;
    out.data.set(img.data.subarray(src, src + r.w * c), y * r.w * c);
  }
  return out;
}

export type ResizeMethod = 'nearest' | 'bilinear';

/**
 * Resize with pixel-centre alignment: source coordinate
 * sx = (x + 0.5)·(W_in / W_out) − 0.5. Identity when sizes are equal.
 */
export function resize(img: Img, width: number, height: number, method: ResizeMethod = 'bilinear'): Img {
  const W = Math.max(1, Math.round(width));
  const H = Math.max(1, Math.round(height));
  const c = img.channels;
  const out = createImg(W, H, c);
  const fx = img.width / W;
  const fy = img.height / H;
  for (let y = 0; y < H; y++) {
    const syf = (y + 0.5) * fy - 0.5;
    for (let x = 0; x < W; x++) {
      const sxf = (x + 0.5) * fx - 0.5;
      const o = (y * W + x) * c;
      if (method === 'nearest') {
        const sx = clampIdx(Math.floor((x + 0.5) * fx), img.width);
        const sy = clampIdx(Math.floor((y + 0.5) * fy), img.height);
        const s = (sy * img.width + sx) * c;
        for (let ch = 0; ch < c; ch++) out.data[o + ch] = img.data[s + ch];
      } else {
        const x0 = Math.floor(sxf), y0 = Math.floor(syf);
        const ax = sxf - x0, ay = syf - y0;
        const xa = clampIdx(x0, img.width), xb = clampIdx(x0 + 1, img.width);
        const ya = clampIdx(y0, img.height), yb = clampIdx(y0 + 1, img.height);
        for (let ch = 0; ch < c; ch++) {
          const p00 = img.data[(ya * img.width + xa) * c + ch];
          const p10 = img.data[(ya * img.width + xb) * c + ch];
          const p01 = img.data[(yb * img.width + xa) * c + ch];
          const p11 = img.data[(yb * img.width + xb) * c + ch];
          out.data[o + ch] = Math.round((1 - ay) * ((1 - ax) * p00 + ax * p10) + ay * ((1 - ax) * p01 + ax * p11));
        }
      }
    }
  }
  return out;
}

/** Fit (w, h) inside maxPixels while keeping aspect ratio. */
export function fitToPixels(w: number, h: number, maxPixels: number): { width: number; height: number; scale: number } {
  if (w * h <= maxPixels) return { width: w, height: h, scale: 1 };
  const scale = Math.sqrt(maxPixels / (w * h));
  return { width: Math.max(1, Math.floor(w * scale)), height: Math.max(1, Math.floor(h * scale)), scale };
}
