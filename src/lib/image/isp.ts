/**
 * Simplified camera ISP (image signal processor) stages on float planes.
 * RAW planes are in digital numbers (DN) until black-level subtraction,
 * normalised 0…1 afterwards. RGB is interleaved Float32Array.
 */
import { cfaColor, type CfaPattern } from './demosaic';
import { blurFloat } from './filters';
import { gaussianRandom, mulberry32 } from './synthetic';

export interface CaptureOptions {
  pattern: CfaPattern;
  bits: number;
  blackLevel: number;
  /** Vignetting strength k: relative illumination = 1 − k·r² (r = 1 at the corner). */
  vignetting: number;
  hotPixels: number;
  /** Read-noise standard deviation in DN. */
  noise: number;
  /** Relative channel response to the illuminant (creates a colour cast). */
  illuminant: [number, number, number];
  exposure: number;
  seed: number;
}

export interface RawCapture {
  data: Float32Array;
  width: number;
  height: number;
  whiteLevel: number;
  hot: number[];
}

/** Normalised squared radius from the image centre (0 centre, 1 corner). */
export function radius2(x: number, y: number, w: number, h: number): number {
  const cx = (w - 1) / 2, cy = (h - 1) / 2;
  return ((x - cx) ** 2 + (y - cy) ** 2) / (cx * cx + cy * cy || 1);
}

/** Generate a RAW Bayer frame from a linear RGB scene (0…1). */
export function simulateCapture(scene: ArrayLike<number>, w: number, h: number, o: CaptureOptions): RawCapture {
  const whiteLevel = 2 ** o.bits - 1;
  const range = whiteLevel - o.blackLevel;
  const rand = mulberry32(o.seed);
  const data = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = cfaColor(o.pattern, x, y);
      const shade = 1 - o.vignetting * radius2(x, y, w, h);
      const signal = scene[3 * (y * w + x) + c] * o.illuminant[c] * o.exposure * shade;
      const v = o.blackLevel + signal * range + o.noise * gaussianRandom(rand);
      data[y * w + x] = Math.round(Math.min(whiteLevel, Math.max(0, v)));
    }
  }
  const hot: number[] = [];
  for (let k = 0; k < o.hotPixels; k++) {
    const i = Math.floor(rand() * w * h);
    data[i] = rand() < 0.8 ? whiteLevel : 0; // mostly hot, some dead
    hot.push(i);
  }
  return { data, width: w, height: h, whiteLevel, hot };
}

/** (v − black) / (white − black), clipped to [0, 1]. */
export function subtractBlack(raw: ArrayLike<number>, black: number, white: number): Float32Array {
  const out = new Float32Array(raw.length);
  const range = white - black;
  for (let i = 0; i < raw.length; i++) out[i] = Math.min(1, Math.max(0, (raw[i] - black) / range));
  return out;
}

/**
 * Defective-pixel correction: compare each photosite with its 8 same-colour
 * neighbours (±2 px); if it lies more than `threshold` outside their
 * [min, max] range it is replaced by their median.
 */
export function correctDefects(raw: Float32Array, w: number, h: number, threshold: number): { data: Float32Array; corrected: number } {
  const out = new Float32Array(raw);
  let corrected = 0;
  const nb: number[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      nb.length = 0;
      for (const [dx, dy] of [[-2, -2], [0, -2], [2, -2], [-2, 0], [2, 0], [-2, 2], [0, 2], [2, 2]]) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h) nb.push(raw[ny * w + nx]);
      }
      if (nb.length < 3) continue;
      nb.sort((a, b) => a - b);
      const v = raw[y * w + x];
      if (v > nb[nb.length - 1] + threshold || v < nb[0] - threshold) {
        const m = nb.length >> 1;
        out[y * w + x] = nb.length % 2 ? nb[m] : (nb[m - 1] + nb[m]) / 2;
        corrected++;
      }
    }
  }
  return { data: out, corrected };
}

/** Lens-shading correction with the calibrated radial model: gain = 1 / (1 − k·r²). */
export function lensShadingCorrect(raw: Float32Array, w: number, h: number, k: number): Float32Array {
  const out = new Float32Array(raw.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = raw[y * w + x] / Math.max(0.05, 1 - k * radius2(x, y, w, h));
  return out;
}

/** Grey-world white balance: gains that make the mean R and B equal to the mean G. */
export function grayWorldGains(raw: Float32Array, w: number, h: number, pattern: CfaPattern): [number, number, number] {
  const sum = [0, 0, 0];
  const n = [0, 0, 0];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = cfaColor(pattern, x, y);
      sum[c] += raw[y * w + x];
      n[c]++;
    }
  const m = sum.map((s, i) => s / Math.max(1, n[i]));
  return [m[1] / (m[0] || 1), 1, m[1] / (m[2] || 1)];
}

export function applyWhiteBalance(raw: Float32Array, w: number, h: number, pattern: CfaPattern, gains: [number, number, number]): Float32Array {
  const out = new Float32Array(raw.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = raw[y * w + x] * gains[cfaColor(pattern, x, y)];
  return out;
}

/** out = M · [r g b]ᵀ for each pixel (M row-major 3×3). */
export function applyCCM(rgb: Float32Array, m: number[]): Float32Array {
  const out = new Float32Array(rgb.length);
  for (let i = 0; i < rgb.length; i += 3) {
    const r = rgb[i], g = rgb[i + 1], b = rgb[i + 2];
    out[i] = m[0] * r + m[1] * g + m[2] * b;
    out[i + 1] = m[3] * r + m[4] * g + m[5] * b;
    out[i + 2] = m[6] * r + m[7] * g + m[8] * b;
  }
  return out;
}

export type GammaMode = 'srgb' | 'linear' | 'custom';

/** sRGB OETF (IEC 61966-2-1). */
export function srgbEncode(v: number): number {
  const c = Math.min(1, Math.max(0, v));
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

export function applyGamma(rgb: Float32Array, mode: GammaMode, gamma = 2.2): Float32Array {
  const out = new Float32Array(rgb.length);
  for (let i = 0; i < rgb.length; i++) {
    const c = Math.min(1, Math.max(0, rgb[i]));
    out[i] = mode === 'srgb' ? srgbEncode(c) : mode === 'custom' ? Math.pow(c, 1 / gamma) : c;
  }
  return out;
}

function perChannel(rgb: Float32Array, w: number, h: number, f: (p: Float32Array) => Float32Array): Float32Array {
  const out = new Float32Array(rgb.length);
  for (let c = 0; c < 3; c++) {
    const p = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) p[i] = rgb[3 * i + c];
    const q = f(p);
    for (let i = 0; i < w * h; i++) out[3 * i + c] = q[i];
  }
  return out;
}

/** Noise reduction: Gaussian low-pass per channel (simple; real ISPs use edge-aware filters). */
export const denoise = (rgb: Float32Array, w: number, h: number, sigma: number) => perChannel(rgb, w, h, (p) => blurFloat(p, w, h, sigma));

/** Unsharp mask: out = in + amount·(in − blur(in, σ)). */
export function unsharpMask(rgb: Float32Array, w: number, h: number, sigma: number, amount: number): Float32Array {
  return perChannel(rgb, w, h, (p) => {
    const b = blurFloat(p, w, h, sigma);
    const o = new Float32Array(p.length);
    for (let i = 0; i < p.length; i++) o[i] = p[i] + amount * (p[i] - b[i]);
    return o;
  });
}

/** Float RGB (0…1) → RGBA bytes. */
export function rgbFloatToRGBA(rgb: ArrayLike<number>, scale = 255): Uint8ClampedArray {
  const n = rgb.length / 3;
  const out = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) {
    out[4 * i] = Math.round(rgb[3 * i] * scale);
    out[4 * i + 1] = Math.round(rgb[3 * i + 1] * scale);
    out[4 * i + 2] = Math.round(rgb[3 * i + 2] * scale);
    out[4 * i + 3] = 255;
  }
  return out;
}

/** CFA plane (0…max) → RGBA, either as gray or tinted by filter colour. */
export function cfaToRGBA(raw: ArrayLike<number>, w: number, h: number, pattern: CfaPattern, max: number, tinted: boolean): Uint8ClampedArray {
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const v = Math.round((Math.min(max, Math.max(0, raw[i])) / max) * 255);
      const c = cfaColor(pattern, x, y);
      for (let k = 0; k < 3; k++) out[4 * i + k] = tinted ? (k === c ? v : 0) : v;
      out[4 * i + 3] = 255;
    }
  return out;
}
