import { demosaic, type CfaPattern } from '@/lib/image/demosaic';
import { cfaToRGBA } from '@/lib/image/isp';
import type { PixelFormat } from '@/lib/pixelFormats';

export type BayerView = 'mosaic' | 'gray' | 'demosaic';

/** Render decoded samples to RGBA, scaling high bit depths to 8-bit (full range or min…max stretch). */
export function renderSamples(samples: number[], f: PixelFormat, w: number, h: number, opts: { stretch: boolean; bayerView: BayerView; pattern: CfaPattern }): Uint8ClampedArray {
  const full = 2 ** f.validBits - 1;
  let lo = 0, hi = full;
  if (opts.stretch && samples.length) {
    lo = Math.min(...samples);
    hi = Math.max(...samples);
    if (hi === lo) hi = lo + 1;
  }
  const norm = samples.map((v) => (v - lo) / (hi - lo));
  const out = new Uint8ClampedArray(w * h * 4);
  if (f.family === 'bayer') {
    if (opts.bayerView === 'demosaic') {
      const rgb = demosaic(norm, w, h, opts.pattern, 'bilinear', 1);
      for (let i = 0; i < w * h; i++) {
        for (let c = 0; c < 3; c++) out[4 * i + c] = Math.round(rgb[3 * i + c] * 255);
        out[4 * i + 3] = 255;
      }
      return out;
    }
    return cfaToRGBA(norm, w, h, opts.pattern, 1, opts.bayerView === 'mosaic');
  }
  for (let i = 0; i < w * h; i++) {
    if (f.channels === 1) {
      out[4 * i] = out[4 * i + 1] = out[4 * i + 2] = Math.round(norm[i] * 255);
    } else {
      const s = 3 * i;
      const [r, g, b] = f.family === 'bgr' ? [norm[s + 2], norm[s + 1], norm[s]] : [norm[s], norm[s + 1], norm[s + 2]];
      out[4 * i] = Math.round(r * 255);
      out[4 * i + 1] = Math.round(g * 255);
      out[4 * i + 2] = Math.round(b * 255);
    }
    out[4 * i + 3] = 255;
  }
  return out;
}
