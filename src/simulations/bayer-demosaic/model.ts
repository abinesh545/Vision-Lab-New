import { LUMA_WEIGHTS } from '@/lib/image/color';
import { demosaic, mosaic, type CfaPattern, type DemosaicMethod } from '@/lib/image/demosaic';
import { psnr } from '@/lib/image/metrics';

export const METHODS: DemosaicMethod[] = ['nearest', 'bilinear', 'malvar'];

export interface BayerModel {
  size: number;
  max: number;
  truth: Float32Array;
  raw: Float32Array;
  recon: Record<DemosaicMethod, Float32Array>;
  psnr: Record<DemosaicMethod, number>;
}

/** Quantise a 0…1 scene to the bit depth, mosaic with `captured`, demosaic assuming `decoded`. */
export function buildModel(scene: Float32Array, size: number, bits: number, captured: CfaPattern, decoded: CfaPattern): BayerModel {
  const max = 2 ** bits - 1;
  const truth = scene.map((v) => Math.round(Math.min(1, Math.max(0, v)) * max));
  const raw = mosaic(truth, size, size, captured);
  const recon = {} as Record<DemosaicMethod, Float32Array>;
  const ps = {} as Record<DemosaicMethod, number>;
  for (const m of METHODS) {
    recon[m] = demosaic(raw, size, size, decoded, m, max).map(Math.round);
    ps[m] = psnr(truth, recon[m], max);
  }
  return { size, max, truth, raw, recon, psnr: ps };
}

export function rgbToRGBA(rgb: ArrayLike<number>, max: number): Uint8ClampedArray {
  const n = rgb.length / 3;
  const out = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) out[4 * i + c] = Math.round((rgb[3 * i + c] / max) * 255);
    out[4 * i + 3] = 255;
  }
  return out;
}

export function grayRGBA(rgb: ArrayLike<number>, max: number): Uint8ClampedArray {
  const [wr, wg, wb] = LUMA_WEIGHTS.bt601;
  const n = rgb.length / 3;
  const out = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) {
    const g = Math.round(((wr * rgb[3 * i] + wg * rgb[3 * i + 1] + wb * rgb[3 * i + 2]) / max) * 255);
    out[4 * i] = g;
    out[4 * i + 1] = g;
    out[4 * i + 2] = g;
    out[4 * i + 3] = 255;
  }
  return out;
}

/** Downscale an RGBA image (box average) to size×size floats 0…1 (centre square crop). */
export function rgbaToScene(data: Uint8ClampedArray, w: number, h: number, size: number): Float32Array {
  const side = Math.min(w, h);
  const ox = (w - side) / 2, oy = (h - side) / 2;
  const out = new Float32Array(size * size * 3);
  const step = side / size;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const acc = [0, 0, 0];
      let n = 0;
      for (let sy = Math.floor(oy + y * step); sy < Math.floor(oy + (y + 1) * step); sy++)
        for (let sx = Math.floor(ox + x * step); sx < Math.floor(ox + (x + 1) * step); sx++) {
          const o = 4 * (sy * w + sx);
          acc[0] += data[o];
          acc[1] += data[o + 1];
          acc[2] += data[o + 2];
          n++;
        }
      for (let c = 0; c < 3; c++) out[3 * (y * size + x) + c] = n ? acc[c] / n / 255 : 0;
    }
  return out;
}
