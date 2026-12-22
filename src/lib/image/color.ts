import { createImg, type Img } from './types';

export type Luma = 'bt601' | 'bt709';

/** Luma weights. BT.601 (SDTV / JPEG / OpenCV cvtColor) and BT.709 (HDTV / sRGB primaries). */
export const LUMA_WEIGHTS: Record<Luma, [number, number, number]> = {
  bt601: [0.299, 0.587, 0.114],
  bt709: [0.2126, 0.7152, 0.0722],
};

/** Build a 3-channel image from browser RGBA bytes (alpha is dropped). */
export function fromRGBA(rgba: ArrayLike<number>, width: number, height: number): Img {
  const out = createImg(width, height, 3);
  for (let i = 0, j = 0; i < width * height; i++, j += 4) {
    out.data[3 * i] = rgba[j];
    out.data[3 * i + 1] = rgba[j + 1];
    out.data[3 * i + 2] = rgba[j + 2];
  }
  return out;
}

/** Convert any Img to browser RGBA bytes (opaque alpha). */
export function toRGBA(img: Img): Uint8ClampedArray {
  const n = img.width * img.height;
  const out = new Uint8ClampedArray(n * 4);
  const c = img.channels;
  for (let i = 0; i < n; i++) {
    const o = 4 * i;
    if (c === 1) {
      const v = img.data[i];
      out[o] = v;
      out[o + 1] = v;
      out[o + 2] = v;
    } else {
      out[o] = img.data[c * i];
      out[o + 1] = img.data[c * i + 1];
      out[o + 2] = img.data[c * i + 2];
    }
    out[o + 3] = 255;
  }
  return out;
}

/** Weighted-sum grayscale, rounded to nearest integer. Gray input is returned as a copy. */
export function toGray(img: Img, luma: Luma = 'bt601'): Img {
  const out = createImg(img.width, img.height, 1);
  const n = img.width * img.height;
  if (img.channels === 1) {
    out.data.set(img.data);
    return out;
  }
  const [wr, wg, wb] = LUMA_WEIGHTS[luma];
  const c = img.channels;
  for (let i = 0; i < n; i++) out.data[i] = Math.round(wr * img.data[c * i] + wg * img.data[c * i + 1] + wb * img.data[c * i + 2]);
  return out;
}

export function grayValue(r: number, g: number, b: number, luma: Luma = 'bt601'): number {
  const [wr, wg, wb] = LUMA_WEIGHTS[luma];
  return Math.round(wr * r + wg * g + wb * b);
}

/** One channel (0 = R, 1 = G, 2 = B) as a gray image. */
export function extractChannel(img: Img, channel: number): Img {
  const out = createImg(img.width, img.height, 1);
  const c = img.channels;
  const ch = c === 1 ? 0 : channel;
  for (let i = 0; i < img.width * img.height; i++) out.data[i] = img.data[c * i + ch];
  return out;
}

/** Channel shown as a tinted RGB image (other channels zero). */
export function tintChannel(img: Img, channel: number): Img {
  const out = createImg(img.width, img.height, 3);
  const c = img.channels;
  const ch = c === 1 ? 0 : channel;
  for (let i = 0; i < img.width * img.height; i++) out.data[3 * i + channel] = img.data[c * i + ch];
  return out;
}

/** True if every pixel has R = G = B. */
export function isGrayscale(img: Img): boolean {
  if (img.channels === 1) return true;
  const c = img.channels;
  for (let i = 0; i < img.width * img.height; i++) {
    const r = img.data[c * i];
    if (img.data[c * i + 1] !== r || img.data[c * i + 2] !== r) return false;
  }
  return true;
}

/** 256-bin histogram of one channel (channel ignored for gray images). */
export function histogram(img: Img, channel = 0): Uint32Array {
  const h = new Uint32Array(256);
  const c = img.channels;
  const ch = c === 1 ? 0 : channel;
  for (let i = 0; i < img.width * img.height; i++) h[img.data[c * i + ch]]++;
  return h;
}

export interface HistStats {
  count: number;
  min: number;
  max: number;
  mean: number;
  std: number;
}

/** Statistics computed from a histogram (population standard deviation). */
export function histStats(hist: ArrayLike<number>): HistStats {
  let count = 0;
  let sum = 0;
  let min = -1;
  let max = -1;
  for (let v = 0; v < hist.length; v++) {
    const n = hist[v];
    if (!n) continue;
    if (min < 0) min = v;
    max = v;
    count += n;
    sum += n * v;
  }
  if (!count) return { count: 0, min: 0, max: 0, mean: 0, std: 0 };
  const mean = sum / count;
  let ss = 0;
  for (let v = 0; v < hist.length; v++) if (hist[v]) ss += hist[v] * (v - mean) ** 2;
  return { count, min, max, mean, std: Math.sqrt(ss / count) };
}
