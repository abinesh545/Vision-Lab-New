import { blurFloat } from './filters';
import { histogram } from './color';
import { clampIdx, createImg, type Img } from './types';

/**
 * Otsu's method: the threshold t maximising between-class variance
 * σ²_B(t) = ω0·ω1·(μ0 − μ1)², where class 0 = values ≤ t, class 1 = values > t.
 */
export function otsuThreshold(hist: ArrayLike<number>): number {
  let total = 0;
  let sumAll = 0;
  for (let v = 0; v < hist.length; v++) {
    total += hist[v];
    sumAll += v * hist[v];
  }
  if (!total) return 0;
  let w0 = 0;
  let sum0 = 0;
  let best = -1;
  let bestT = 0;
  for (let t = 0; t < hist.length; t++) {
    w0 += hist[t];
    if (!w0) continue;
    const w1 = total - w0;
    if (!w1) break;
    sum0 += t * hist[t];
    const mu0 = sum0 / w0;
    const mu1 = (sumAll - sum0) / w1;
    const between = w0 * w1 * (mu0 - mu1) ** 2;
    if (between > best) {
      best = between;
      bestT = t;
    }
  }
  return bestT;
}

export function otsuOf(gray: Img): number {
  return otsuThreshold(histogram(gray));
}

/** Binary threshold: value > t → 255 else 0 (inverted if `invert`). */
export function threshold(gray: Img, t: number, invert = false): Img {
  const out = createImg(gray.width, gray.height, 1);
  for (let i = 0; i < gray.data.length; i++) out.data[i] = (gray.data[i] > t) !== invert ? 255 : 0;
  return out;
}

/**
 * Adaptive threshold (OpenCV semantics): T(x,y) = local mean − C over a
 * block×block window (box or Gaussian weighted); pixel > T → 255.
 */
export function adaptiveThreshold(gray: Img, block: number, C: number, method: 'mean' | 'gaussian' = 'mean', invert = false): Img {
  const { width: w, height: h } = gray;
  const b = Math.max(3, block | 1);
  const r = b >> 1;
  let local: Float32Array;
  if (method === 'gaussian') {
    const sigma = 0.3 * ((b - 1) * 0.5 - 1) + 0.8;
    local = blurFloat(gray.data, w, h, sigma);
  } else {
    // Box mean via a summed-area table on the replicate-padded image.
    const pw = w + 2 * r;
    const ph = h + 2 * r;
    const sat = new Float64Array((pw + 1) * (ph + 1));
    for (let y = 0; y < ph; y++) {
      let rowSum = 0;
      for (let x = 0; x < pw; x++) {
        rowSum += gray.data[clampIdx(y - r, h) * w + clampIdx(x - r, w)];
        sat[(y + 1) * (pw + 1) + x + 1] = sat[y * (pw + 1) + x + 1] + rowSum;
      }
    }
    local = new Float32Array(w * h);
    const area = b * b;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const x0 = x, y0 = y, x1 = x + b, y1 = y + b;
        const s = sat[y1 * (pw + 1) + x1] - sat[y0 * (pw + 1) + x1] - sat[y1 * (pw + 1) + x0] + sat[y0 * (pw + 1) + x0];
        local[y * w + x] = s / area;
      }
    }
  }
  const out = createImg(w, h, 1);
  for (let i = 0; i < w * h; i++) out.data[i] = (gray.data[i] > local[i] - C) !== invert ? 255 : 0;
  return out;
}
