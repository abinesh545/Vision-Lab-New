/**
 * Small shared helpers for calculator definitions: storage-size units and the
 * pixel-format select list. Decimal units (KB, MB, GB, TB) are powers of 1000,
 * binary units (KiB, MiB, GiB, TiB) are powers of 1024.
 */
import { PIXEL_FORMATS, getPixelFormat } from '@/lib/pixelFormats';
import { assertFinite, assertPositive } from './validate';

export const SIZE_UNITS: Record<string, number> = {
  B: 1,
  KB: 1e3,
  MB: 1e6,
  GB: 1e9,
  TB: 1e12,
  KiB: 1024,
  MiB: 1024 ** 2,
  GiB: 1024 ** 3,
  TiB: 1024 ** 4,
};

export const SIZE_UNIT_OPTIONS = Object.keys(SIZE_UNITS).map((u) => ({
  value: u,
  label: u === 'B' ? 'bytes' : `${u} (${/i/.test(u) ? 'binary' : 'decimal'})`,
}));

export function toBytes(value: number, unit: string): number {
  assertFinite('size', value);
  const f = SIZE_UNITS[unit];
  if (!f) throw new Error(`Unknown size unit: ${unit}`);
  return value * f;
}

export function fromBytes(bytes: number, unit: string): number {
  assertFinite('bytes', bytes);
  const f = SIZE_UNITS[unit];
  if (!f) throw new Error(`Unknown size unit: ${unit}`);
  return bytes / f;
}

/** Select options for every catalogue pixel format plus a "custom bpp" entry. */
export const PIXEL_FORMAT_OPTIONS = [
  ...PIXEL_FORMATS.map((p) => ({ value: p.id, label: `${p.id} (${p.bitsPerPixel} bpp)` })),
  { value: 'custom', label: 'Custom bits per pixel' },
];

/** Stored bits per pixel for a catalogue format id, or the custom value. */
export function bitsPerPixelFor(formatId: string, customBpp?: number): number {
  if (formatId === 'custom') {
    assertPositive('Custom bits per pixel', customBpp ?? NaN);
    return customBpp as number;
  }
  return getPixelFormat(formatId).bitsPerPixel;
}

/** Common aspect ratios for reverse "MP → W×H" calculations. */
export const ASPECT_OPTIONS = [
  { value: '1:1', label: '1:1 (square)' },
  { value: '4:3', label: '4:3' },
  { value: '5:4', label: '5:4' },
  { value: '3:2', label: '3:2' },
  { value: '16:9', label: '16:9' },
  { value: '16:10', label: '16:10' },
  { value: '20:9', label: '20:9 (1600×720)' },
  { value: '1.2:1', label: '1.2:1 (2448×2048-like, 1.195)' },
];

export function parseAspect(s: string): { a: number; b: number } {
  const m = /^\s*([\d.]+)\s*:\s*([\d.]+)\s*$/.exec(s);
  if (!m) throw new Error(`Invalid aspect ratio: ${s}`);
  const a = Number(m[1]);
  const b = Number(m[2]);
  assertPositive('aspect width', a);
  assertPositive('aspect height', b);
  return { a, b };
}
