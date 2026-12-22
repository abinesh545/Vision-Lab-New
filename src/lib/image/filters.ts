import { clampIdx, createImg, type Img } from './types';

/** Normalised 1-D Gaussian kernel, radius defaults to ceil(3σ). */
export function gaussianKernel(sigma: number, radius = Math.max(1, Math.ceil(3 * sigma))): Float32Array {
  const k = new Float32Array(2 * radius + 1);
  if (sigma <= 0) {
    k[radius] = 1;
    return k;
  }
  let sum = 0;
  for (let i = -radius; i <= radius; i++) {
    const v = Math.exp(-(i * i) / (2 * sigma * sigma));
    k[i + radius] = v;
    sum += v;
  }
  for (let i = 0; i < k.length; i++) k[i] /= sum;
  return k;
}

/** Separable convolution of a float plane with replicate border. */
export function convolveSeparableFloat(src: ArrayLike<number>, w: number, h: number, kx: ArrayLike<number>, ky: ArrayLike<number>): Float32Array {
  const rx = (kx.length - 1) >> 1;
  const ry = (ky.length - 1) >> 1;
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let i = -rx; i <= rx; i++) s += kx[i + rx] * src[row + clampIdx(x + i, w)];
      tmp[row + x] = s;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let i = -ry; i <= ry; i++) s += ky[i + ry] * tmp[clampIdx(y + i, h) * w + x];
      out[y * w + x] = s;
    }
  }
  return out;
}

/** Gaussian blur of a float plane. */
export function blurFloat(src: ArrayLike<number>, w: number, h: number, sigma: number): Float32Array {
  if (sigma <= 0) return Float32Array.from(src);
  const k = gaussianKernel(sigma);
  return convolveSeparableFloat(src, w, h, k, k);
}

/** Split an Img into per-channel float planes. */
export function planes(img: Img): Float32Array[] {
  const n = img.width * img.height;
  const res: Float32Array[] = [];
  const c = Math.min(img.channels, 3);
  for (let ch = 0; ch < c; ch++) {
    const p = new Float32Array(n);
    for (let i = 0; i < n; i++) p[i] = img.data[img.channels * i + ch];
    res.push(p);
  }
  return res;
}

export function fromPlanes(ps: Float32Array[], w: number, h: number): Img {
  const c = ps.length as 1 | 3;
  const out = createImg(w, h, c);
  for (let ch = 0; ch < c; ch++) for (let i = 0; i < w * h; i++) out.data[c * i + ch] = Math.round(ps[ch][i]);
  return out;
}

/** Separable Gaussian blur applied per channel. */
export function gaussianBlur(img: Img, sigma: number): Img {
  const k = gaussianKernel(sigma);
  return fromPlanes(planes(img).map((p) => convolveSeparableFloat(p, img.width, img.height, k, k)), img.width, img.height);
}

/**
 * Median filter (odd k) using Huang's sliding-histogram algorithm,
 * replicate border, applied per channel.
 */
export function medianBlur(img: Img, k: number): Img {
  const r = Math.max(0, (k - 1) >> 1);
  const { width: w, height: h } = img;
  const c = Math.min(img.channels, 3);
  const out = createImg(w, h, c as 1 | 3);
  const half = ((2 * r + 1) * (2 * r + 1)) >> 1;
  const hist = new Int32Array(256);
  for (let ch = 0; ch < c; ch++) {
    const at = (x: number, y: number) => img.data[img.channels * (clampIdx(y, h) * w + clampIdx(x, w)) + ch];
    for (let y = 0; y < h; y++) {
      hist.fill(0);
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) hist[at(dx, y + dy)]++;
      for (let x = 0; x < w; x++) {
        if (x > 0) {
          for (let dy = -r; dy <= r; dy++) {
            hist[at(x - r - 1, y + dy)]--;
            hist[at(x + r, y + dy)]++;
          }
        }
        let acc = 0;
        let v = 0;
        for (; v < 256; v++) {
          acc += hist[v];
          if (acc > half) break;
        }
        out.data[c * (y * w + x) + ch] = v;
      }
    }
  }
  return out;
}

export interface Gradients {
  gx: Float32Array;
  gy: Float32Array;
  mag: Float32Array;
}

/** 3×3 Sobel derivatives of a gray plane (replicate border). */
export function sobel(src: ArrayLike<number>, w: number, h: number): Gradients {
  const gx = new Float32Array(w * h);
  const gy = new Float32Array(w * h);
  const mag = new Float32Array(w * h);
  const p = (x: number, y: number) => src[clampIdx(y, h) * w + clampIdx(x, w)];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = p(x - 1, y - 1), b = p(x, y - 1), c = p(x + 1, y - 1);
      const d = p(x - 1, y), f = p(x + 1, y);
      const g = p(x - 1, y + 1), hh = p(x, y + 1), k = p(x + 1, y + 1);
      const sx = c + 2 * f + k - (a + 2 * d + g);
      const sy = g + 2 * hh + k - (a + 2 * b + c);
      const i = y * w + x;
      gx[i] = sx;
      gy[i] = sy;
      mag[i] = Math.hypot(sx, sy);
    }
  }
  return { gx, gy, mag };
}

/** Sobel gradient magnitude scaled by 1/4 (a full 0→255 step edge maps to 255). */
export function sobelImage(gray: Img): Img {
  const { mag } = sobel(gray.data, gray.width, gray.height);
  const out = createImg(gray.width, gray.height, 1);
  for (let i = 0; i < mag.length; i++) out.data[i] = Math.round(mag[i] / 4);
  return out;
}

export interface CannyResult {
  edges: Img;
  edgeCount: number;
}

/**
 * Canny edge detector: Gaussian smoothing → Sobel → non-maximum suppression
 * (4 quantised directions) → double threshold → hysteresis (8-connected).
 * Thresholds apply to the L2 Sobel magnitude (0 … ≈1442 for 8-bit input).
 */
export function canny(gray: Img, low: number, high: number, sigma = 1.4): CannyResult {
  const { width: w, height: h } = gray;
  const smooth = sigma > 0 ? blurFloat(gray.data, w, h, sigma) : Float32Array.from(gray.data);
  const { gx, gy, mag } = sobel(smooth, w, h);
  const nms = new Float32Array(w * h);
  const m = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : mag[y * w + x]);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const v = mag[i];
      if (v === 0) continue;
      let ang = (Math.atan2(gy[i], gx[i]) * 180) / Math.PI;
      if (ang < 0) ang += 180;
      let dx: number, dy: number;
      if (ang < 22.5 || ang >= 157.5) [dx, dy] = [1, 0];
      else if (ang < 67.5) [dx, dy] = [1, 1];
      else if (ang < 112.5) [dx, dy] = [0, 1];
      else [dx, dy] = [-1, 1];
      if (v >= m(x + dx, y + dy) && v >= m(x - dx, y - dy)) nms[i] = v;
    }
  }
  const lo = Math.min(low, high);
  const hi = Math.max(low, high);
  const state = new Uint8Array(w * h); // 0 none, 1 weak, 2 strong
  const stack: number[] = [];
  for (let i = 0; i < w * h; i++) {
    if (nms[i] >= hi) {
      state[i] = 2;
      stack.push(i);
    } else if (nms[i] >= lo) state[i] = 1;
  }
  while (stack.length) {
    const i = stack.pop()!;
    const x = i % w;
    const y = (i - x) / w;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (state[j] === 1) {
          state[j] = 2;
          stack.push(j);
        }
      }
    }
  }
  const edges = createImg(w, h, 1);
  let edgeCount = 0;
  for (let i = 0; i < w * h; i++) {
    if (state[i] === 2) {
      edges.data[i] = 255;
      edgeCount++;
    }
  }
  return { edges, edgeCount };
}
