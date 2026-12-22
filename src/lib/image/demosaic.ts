/**
 * Bayer colour-filter-array (CFA) mosaicing and demosaicing.
 *
 * Planes are Float32Array; RGB is interleaved (3 floats per pixel). Values may
 * be in any unit (normalised 0…1 or digital numbers). Borders use reflect-101
 * mirroring, which preserves the CFA colour of mirrored photosites, so a
 * flat-colour image is reconstructed exactly by every method.
 */
import { reflect101 } from './types';

export type CfaPattern = 'RGGB' | 'BGGR' | 'GBRG' | 'GRBG';
export const CFA_PATTERNS: CfaPattern[] = ['RGGB', 'BGGR', 'GBRG', 'GRBG'];
export type Channel = 0 | 1 | 2;
export const CHANNEL_NAMES = ['R', 'G', 'B'] as const;

/** Colour filter (0 = R, 1 = G, 2 = B) over photosite (x, y). */
export function cfaColor(pattern: CfaPattern, x: number, y: number): Channel {
  const ch = pattern[((y & 1) << 1) | (x & 1)];
  return ch === 'R' ? 0 : ch === 'G' ? 1 : 2;
}

/** Sample an RGB image through the CFA: each photosite keeps one channel. */
export function mosaic(rgb: ArrayLike<number>, w: number, h: number, pattern: CfaPattern): Float32Array {
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = rgb[3 * (y * w + x) + cfaColor(pattern, x, y)];
  return out;
}

export type DemosaicMethod = 'nearest' | 'bilinear' | 'malvar';
export const DEMOSAIC_LABELS: Record<DemosaicMethod, string> = {
  nearest: 'Nearest neighbour',
  bilinear: 'Bilinear',
  malvar: 'Malvar-He-Cutler (gradient-corrected)',
};

export interface Tap {
  /** Photosite actually read (after border mirroring). */
  x: number;
  y: number;
  weight: number;
}

function merge(taps: Tap[]): Tap[] {
  const m = new Map<string, Tap>();
  for (const t of taps) {
    const k = `${t.x},${t.y}`;
    const e = m.get(k);
    if (e) e.weight += t.weight;
    else m.set(k, { ...t });
  }
  return [...m.values()].filter((t) => Math.abs(t.weight) > 1e-12);
}

const tapsFrom = (x: number, y: number, w: number, h: number, list: [number, number, number][]): Tap[] =>
  merge(list.map(([dx, dy, wt]) => ({ x: reflect101(x + dx, w), y: reflect101(y + dy, h), weight: wt })));

// Malvar-He-Cutler 2004 5×5 kernels (all divided by 8), written as [dx, dy, weight].
function kernel(rows: number[][]): [number, number, number][] {
  const out: [number, number, number][] = [];
  rows.forEach((row, j) => row.forEach((v, i) => v && out.push([i - 2, j - 2, v / 8])));
  return out;
}
const MHC_G_AT_RB = kernel([
  [0, 0, -1, 0, 0],
  [0, 0, 2, 0, 0],
  [-1, 2, 4, 2, -1],
  [0, 0, 2, 0, 0],
  [0, 0, -1, 0, 0],
]);
/** At a G site, the channel whose photosites are the horizontal neighbours. */
const MHC_AT_G_HORIZ = kernel([
  [0, 0, 0.5, 0, 0],
  [0, -1, 0, -1, 0],
  [-1, 4, 5, 4, -1],
  [0, -1, 0, -1, 0],
  [0, 0, 0.5, 0, 0],
]);
/** At a G site, the channel whose photosites are the vertical neighbours. */
const MHC_AT_G_VERT = kernel([
  [0, 0, -1, 0, 0],
  [0, -1, 4, -1, 0],
  [0.5, 0, 5, 0, 0.5],
  [0, -1, 4, -1, 0],
  [0, 0, -1, 0, 0],
]);
/** R at a B site or B at an R site. */
const MHC_RB_AT_BR = kernel([
  [0, 0, -1.5, 0, 0],
  [0, 2, 0, 2, 0],
  [-1.5, 0, 6, 0, -1.5],
  [0, 2, 0, 2, 0],
  [0, 0, -1.5, 0, 0],
]);

/**
 * The exact photosites and weights a method uses to estimate channel `c` at (x, y).
 * value = Σ weight · raw[tap]. Used both by the demosaic functions and the UI.
 */
export function reconstructionTaps(method: DemosaicMethod, pattern: CfaPattern, x: number, y: number, w: number, h: number, c: Channel): Tap[] {
  const own = cfaColor(pattern, x, y);
  if (c === own) return [{ x, y, weight: 1 }];
  const horizCh = cfaColor(pattern, reflect101(x + 1, w), y);
  if (method === 'nearest') {
    // Same-row neighbour for the channel found horizontally; otherwise the photosite of that colour in the 2×2 cell.
    if (c === horizCh) return [{ x: reflect101(x ^ 1, w), y, weight: 1 }];
    const x0 = x & ~1, y0 = y & ~1;
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const px = reflect101(x0 + dx, w), py = reflect101(y0 + dy, h);
      if (cfaColor(pattern, px, py) === c) return [{ x: px, y: py, weight: 1 }];
    }
    return [{ x, y, weight: 1 }];
  }
  if (method === 'bilinear') {
    if (own === 1) {
      return c === horizCh
        ? tapsFrom(x, y, w, h, [[-1, 0, 0.5], [1, 0, 0.5]])
        : tapsFrom(x, y, w, h, [[0, -1, 0.5], [0, 1, 0.5]]);
    }
    return c === 1
      ? tapsFrom(x, y, w, h, [[-1, 0, 0.25], [1, 0, 0.25], [0, -1, 0.25], [0, 1, 0.25]])
      : tapsFrom(x, y, w, h, [[-1, -1, 0.25], [1, -1, 0.25], [-1, 1, 0.25], [1, 1, 0.25]]);
  }
  // Malvar-He-Cutler
  if (own === 1) return tapsFrom(x, y, w, h, c === horizCh ? MHC_AT_G_HORIZ : MHC_AT_G_VERT);
  return tapsFrom(x, y, w, h, c === 1 ? MHC_G_AT_RB : MHC_RB_AT_BR);
}

/** Demosaic a CFA plane into interleaved RGB. `clampMax` (optional) clips results to [0, clampMax]. */
export function demosaic(raw: ArrayLike<number>, w: number, h: number, pattern: CfaPattern, method: DemosaicMethod, clampMax?: number): Float32Array {
  const out = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      for (let c = 0 as Channel; c < 3; c = (c + 1) as Channel) {
        const taps = reconstructionTaps(method, pattern, x, y, w, h, c);
        let v = 0;
        for (const t of taps) v += t.weight * raw[t.y * w + t.x];
        if (clampMax !== undefined) v = Math.min(clampMax, Math.max(0, v));
        out[3 * (y * w + x) + c] = v;
      }
    }
  }
  return out;
}

export const demosaicNearest = (raw: ArrayLike<number>, w: number, h: number, p: CfaPattern) => demosaic(raw, w, h, p, 'nearest');
export const demosaicBilinear = (raw: ArrayLike<number>, w: number, h: number, p: CfaPattern) => demosaic(raw, w, h, p, 'bilinear');
export const demosaicMalvar = (raw: ArrayLike<number>, w: number, h: number, p: CfaPattern, clampMax?: number) => demosaic(raw, w, h, p, 'malvar', clampMax);
