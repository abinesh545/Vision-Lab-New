/**
 * Image quality metrics on interleaved sample arrays.
 */

/** Mean squared error between two equally sized arrays, optionally on a channel subset of RGBA data. */
export function mse(a: ArrayLike<number>, b: ArrayLike<number>, opts: { stride?: number; channels?: number } = {}): number {
  if (a.length !== b.length) throw new Error('mse: arrays differ in length');
  const stride = opts.stride ?? 1;
  const ch = opts.channels ?? stride;
  let s = 0;
  let n = 0;
  for (let i = 0; i < a.length; i += stride) {
    for (let c = 0; c < ch; c++) {
      const d = a[i + c] - b[i + c];
      s += d * d;
      n++;
    }
  }
  return n ? s / n : 0;
}

/** PSNR in dB for a given peak value (255 for 8-bit). Infinity when identical. */
export function psnrFromMse(m: number, peak = 255): number {
  return m === 0 ? Infinity : 10 * Math.log10((peak * peak) / m);
}

export function psnr(a: ArrayLike<number>, b: ArrayLike<number>, peak = 255, opts: { stride?: number; channels?: number } = {}): number {
  return psnrFromMse(mse(a, b, opts), peak);
}

/** PSNR of RGBA buffers on R,G,B only (alpha ignored). */
export const psnrRGBA = (a: ArrayLike<number>, b: ArrayLike<number>) => psnr(a, b, 255, { stride: 4, channels: 3 });

/**
 * Amplified absolute difference map of two RGBA buffers → RGBA buffer.
 * Each channel: min(255, |a − b|·gain). Returns also the max absolute error.
 */
export function diffMapRGBA(a: ArrayLike<number>, b: ArrayLike<number>, gain: number): { data: Uint8ClampedArray; maxAbs: number } {
  const out = new Uint8ClampedArray(a.length);
  let maxAbs = 0;
  for (let i = 0; i < a.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const d = Math.abs(a[i + c] - b[i + c]);
      if (d > maxAbs) maxAbs = d;
      out[i + c] = d * gain;
    }
    out[i + 3] = 255;
  }
  return { data: out, maxAbs };
}

export const formatPsnr = (db: number) => (Number.isFinite(db) ? `${db.toFixed(2)} dB` : '∞ (identical)');
