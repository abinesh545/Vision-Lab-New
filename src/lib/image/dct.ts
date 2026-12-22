/**
 * JPEG baseline building blocks on 8×8 blocks (row-major, 64 values):
 * orthonormal 2-D DCT-II / DCT-III, IJG quality scaling of the standard
 * luminance table (ITU-T T.81 Annex K), quantisation, zig-zag and
 * the (run, size) / amplitude representation of AC coefficients.
 */

export const N = 8;

const C = (u: number) => (u === 0 ? Math.SQRT1_2 : 1);
const COS: number[][] = Array.from({ length: N }, (_, x) => Array.from({ length: N }, (_, u) => Math.cos(((2 * x + 1) * u * Math.PI) / 16)));

/** F(u,v) = ¼ C(u) C(v) Σx Σy f(x,y) cos((2x+1)uπ/16) cos((2y+1)vπ/16). Index = v·8 + u (v = row). */
export function dct2(block: ArrayLike<number>): Float64Array {
  const out = new Float64Array(64);
  for (let v = 0; v < N; v++)
    for (let u = 0; u < N; u++) {
      let s = 0;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) s += block[y * N + x] * COS[x][u] * COS[y][v];
      out[v * N + u] = 0.25 * C(u) * C(v) * s;
    }
  return out;
}

/** Inverse: f(x,y) = ¼ Σu Σv C(u) C(v) F(u,v) cos(…) cos(…). */
export function idct2(coef: ArrayLike<number>): Float64Array {
  const out = new Float64Array(64);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let s = 0;
      for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) s += C(u) * C(v) * coef[v * N + u] * COS[x][u] * COS[y][v];
      out[y * N + x] = 0.25 * s;
    }
  return out;
}

/** 8×8 basis image for coefficient (u, v) (values in −0.25…0.25 × C(u)C(v)). */
export function basisFunction(u: number, v: number): Float64Array {
  const c = new Float64Array(64);
  c[v * N + u] = 1;
  return idct2(c);
}

/** Standard JPEG luminance quantisation table (quality 50), row-major. */
export const JPEG_LUMA_Q50 = [
  16, 11, 10, 16, 24, 40, 51, 61,
  12, 12, 14, 19, 26, 58, 60, 55,
  14, 13, 16, 24, 40, 57, 69, 56,
  14, 17, 22, 29, 51, 87, 80, 62,
  18, 22, 37, 56, 68, 109, 103, 77,
  24, 35, 55, 64, 81, 104, 113, 92,
  49, 64, 78, 87, 103, 121, 120, 101,
  72, 92, 95, 98, 112, 100, 103, 99,
];

/** IJG (libjpeg) scale factor: q < 50 → 5000/q, else 200 − 2q (percent). */
export function qualityScale(quality: number): number {
  const q = Math.min(100, Math.max(1, Math.round(quality)));
  return q < 50 ? 5000 / q : 200 - 2 * q;
}

/** Scaled table: floor((Q·scale + 50) / 100), clamped to 1…255 (baseline). */
export function scaledQuantTable(quality: number, base: number[] = JPEG_LUMA_Q50): number[] {
  const s = qualityScale(quality);
  return base.map((q) => Math.min(255, Math.max(1, Math.floor((q * s + 50) / 100))));
}

export const levelShift = (block: ArrayLike<number>) => Array.from(block, (v) => v - 128);

export const quantize = (coef: ArrayLike<number>, table: number[]) => Array.from(coef, (c, i) => Math.round(c / table[i]));
export const dequantize = (q: ArrayLike<number>, table: number[]) => Array.from(q, (c, i) => c * table[i]);

/** ZIGZAG[k] = row-major index of the k-th coefficient in zig-zag order. */
export const ZIGZAG: number[] = (() => {
  const order: number[] = [];
  for (let s = 0; s < 2 * N - 1; s++) {
    const cells: number[] = [];
    for (let y = 0; y < N; y++) {
      const x = s - y;
      if (x >= 0 && x < N) cells.push(y * N + x);
    }
    // even diagonals run bottom-left → top-right
    if (s % 2 === 0) cells.reverse();
    order.push(...cells);
  }
  return order;
})();

export const toZigzag = (block: ArrayLike<number>) => ZIGZAG.map((i) => block[i]);

/** JPEG magnitude category: number of bits needed for |v|. */
export const sizeCategory = (v: number) => (v === 0 ? 0 : Math.floor(Math.log2(Math.abs(v))) + 1);

export type RleSymbol = { run: number; size: number; value: number; kind: 'ac' } | { kind: 'ZRL' } | { kind: 'EOB' };

/** AC coefficients (zig-zag 1…63) as (run, size)/value symbols with ZRL (16 zeros) and EOB. */
export function runLengthAC(zz: number[]): RleSymbol[] {
  const out: RleSymbol[] = [];
  let last = 63;
  while (last > 0 && zz[last] === 0) last--;
  let run = 0;
  for (let k = 1; k <= last; k++) {
    if (zz[k] === 0) {
      run++;
      continue;
    }
    while (run > 15) {
      out.push({ kind: 'ZRL' });
      run -= 16;
    }
    out.push({ kind: 'ac', run, size: sizeCategory(zz[k]), value: zz[k] });
    run = 0;
  }
  if (last < 63) out.push({ kind: 'EOB' });
  return out;
}

export interface JpegBlockResult {
  shifted: number[];
  coef: Float64Array;
  table: number[];
  quantized: number[];
  zigzag: number[];
  rle: RleSymbol[];
  dequantized: number[];
  reconstructed: number[];
  error: number[];
  nonZero: number;
  mse: number;
}

/** Full encode → decode round trip of one 8-bit block. */
export function processBlock(block: ArrayLike<number>, quality: number): JpegBlockResult {
  const shifted = levelShift(block);
  const coef = dct2(shifted);
  const table = scaledQuantTable(quality);
  const quantized = quantize(coef, table);
  const zigzag = toZigzag(quantized);
  const dequantized = dequantize(quantized, table);
  const rec = idct2(dequantized);
  const reconstructed = Array.from(rec, (v) => Math.min(255, Math.max(0, Math.round(v + 128))));
  const error = reconstructed.map((v, i) => v - block[i]);
  const mse = error.reduce((s, e) => s + e * e, 0) / 64;
  return { shifted, coef, table, quantized, zigzag, rle: runLengthAC(zigzag), dequantized, reconstructed, error, nonZero: quantized.filter((q) => q !== 0).length, mse };
}
