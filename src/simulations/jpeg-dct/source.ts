import { LUMA_WEIGHTS } from '@/lib/image/color';
import { mulberry32 } from '@/lib/image/synthetic';

export interface GraySource {
  width: number;
  height: number;
  data: Uint8Array;
}

export function rgbaToGraySource(rgba: ArrayLike<number>, width: number, height: number): GraySource {
  const [wr, wg, wb] = LUMA_WEIGHTS.bt601;
  const data = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i++) data[i] = Math.round(wr * rgba[4 * i] + wg * rgba[4 * i + 1] + wb * rgba[4 * i + 2]);
  return { width, height, data };
}

export function grayToRGBA(src: GraySource, block?: { bx: number; by: number }): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src.width * src.height * 4);
  for (let i = 0; i < src.width * src.height; i++) {
    const v = src.data[i];
    out[4 * i] = out[4 * i + 1] = out[4 * i + 2] = v;
    out[4 * i + 3] = 255;
  }
  if (block) {
    // Outline the selected 8×8 block in orange.
    for (let k = -1; k <= 8; k++)
      for (const [x, y] of [[block.bx * 8 + k, block.by * 8 - 1], [block.bx * 8 + k, block.by * 8 + 8], [block.bx * 8 - 1, block.by * 8 + k], [block.bx * 8 + 8, block.by * 8 + k]]) {
        if (x < 0 || y < 0 || x >= src.width || y >= src.height) continue;
        const o = 4 * (y * src.width + x);
        out[o] = 255;
        out[o + 1] = 140;
        out[o + 2] = 0;
      }
  }
  return out;
}

export function extractBlock(src: GraySource, bx: number, by: number): number[] {
  const out: number[] = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) out.push(src.data[Math.min(src.height - 1, by * 8 + y) * src.width + Math.min(src.width - 1, bx * 8 + x)]);
  return out;
}

export const PRESETS: Record<string, { label: string; make: () => number[] }> = {
  flat: { label: 'Flat (DC only)', make: () => new Array(64).fill(150) },
  hgrad: { label: 'Horizontal gradient', make: () => Array.from({ length: 64 }, (_, i) => 60 + (i % 8) * 20) },
  edge: { label: 'Vertical edge', make: () => Array.from({ length: 64 }, (_, i) => (i % 8 < 4 ? 40 : 210)) },
  diag: { label: 'Diagonal edge', make: () => Array.from({ length: 64 }, (_, i) => ((i % 8) > Math.floor(i / 8) ? 200 : 50)) },
  checker: { label: 'Checkerboard (highest frequency)', make: () => Array.from({ length: 64 }, (_, i) => (((i % 8) + Math.floor(i / 8)) % 2 ? 230 : 25)) },
  noise: { label: 'Random noise', make: () => { const r = mulberry32(5); return Array.from({ length: 64 }, () => Math.round(128 + (r() - 0.5) * 120)); } },
};
