/**
 * Resolution, megapixel, sample-count and packing calculations (calculators 1–4, 6).
 * 1 MP = 1 000 000 pixels (decimal, as used in sensor marketing and datasheets).
 */
import { assertPositive, assertPositiveInt } from './validate';

export interface MegapixelResult {
  pixels: number;
  megapixels: number;
  aspect: number;
}

/** W × H → pixel count and megapixels. */
export function resolutionToMp(width: number, height: number): MegapixelResult {
  assertPositive('Width', width);
  assertPositive('Height', height);
  const pixels = width * height;
  return { pixels, megapixels: pixels / 1e6, aspect: width / height };
}

export interface ResolutionFromMp {
  /** Exact (non-integer) width/height that give exactly the requested MP. */
  widthExact: number;
  heightExact: number;
  /** Width/height rounded to the nearest multiple of `multiple`. */
  width: number;
  height: number;
  /** Megapixels of the rounded resolution. */
  actualMegapixels: number;
}

/**
 * Megapixels + aspect ratio a:b → W × H.
 * W = √(N·a/b), H = W·b/a, with N = MP·10⁶. Rounded dimensions snap to `multiple` (≥ 1 px).
 */
export function mpToResolution(megapixels: number, aspectW: number, aspectH: number, multiple = 1): ResolutionFromMp {
  assertPositive('Megapixels', megapixels);
  assertPositive('Aspect width', aspectW);
  assertPositive('Aspect height', aspectH);
  assertPositiveInt('Rounding multiple', multiple);
  const n = megapixels * 1e6;
  const widthExact = Math.sqrt((n * aspectW) / aspectH);
  const heightExact = (widthExact * aspectH) / aspectW;
  const snap = (x: number) => Math.max(multiple, Math.round(x / multiple) * multiple);
  const width = snap(widthExact);
  const height = snap(heightExact);
  return { widthExact, heightExact, width, height, actualMegapixels: (width * height) / 1e6 };
}

export interface DataSize {
  bytes: number;
  MB: number;
  MiB: number;
  Mbit: number;
}

const dataSize = (bytes: number): DataSize => ({ bytes, MB: bytes / 1e6, MiB: bytes / 1024 ** 2, Mbit: (bytes * 8) / 1e6 });

/** Megapixels × bits per pixel → uncompressed size (no padding, no headers). */
export function mpToBytes(megapixels: number, bitsPerPixel: number): DataSize {
  assertPositive('Megapixels', megapixels);
  assertPositive('Bits per pixel', bitsPerPixel);
  return dataSize((megapixels * 1e6 * bitsPerPixel) / 8);
}

/** Uncompressed size in bytes ÷ bits per pixel → megapixels. */
export function bytesToMp(bytes: number, bitsPerPixel: number): number {
  assertPositive('Size', bytes);
  assertPositive('Bits per pixel', bitsPerPixel);
  return (bytes * 8) / bitsPerPixel / 1e6;
}

export interface SampleCount {
  pixels: number;
  samples: number;
  megapixels: number;
}

/** W × H × channels → pixel and sample counts. */
export function sampleCount(width: number, height: number, channels = 1): SampleCount {
  assertPositive('Width', width);
  assertPositive('Height', height);
  assertPositive('Channels', channels);
  const pixels = width * height;
  return { pixels, samples: pixels * channels, megapixels: pixels / 1e6 };
}

/** Reverse: total samples, one known dimension and channels → the other dimension (may be fractional). */
export function otherDimension(totalSamples: number, knownDimension: number, channels = 1): number {
  assertPositive('Sample count', totalSamples);
  assertPositive('Known dimension', knownDimension);
  assertPositive('Channels', channels);
  return totalSamples / channels / knownDimension;
}

export interface PackingComparison {
  pixels: number;
  bitDepth: number;
  /** Contiguously packed (PFNC "p" / MIPI RAWn): ceil(N·b/8). */
  packedBytes: number;
  /** Unpacked container: 8 bit for ≤ 8-bit data, 16 bit for 9–16 bit, 32 bit above. */
  containerBytes: number;
  containerBits: number;
  /** Data truncated to 8-bit (loses b − 8 LSBs). */
  eightBitBytes: number;
  /** Bits wasted per pixel in the container. */
  paddingBitsPerPixel: number;
  /** Saving of packed vs container, in percent of the container size. */
  savingPercent: number;
  /** Container size / packed size. */
  containerOverhead: number;
  /** MIPI CSI-2 RAWn packing group in pixels (RAW10 = 4, RAW12 = 2, RAW14 = 4 …); null if no MIPI RAW type exists. */
  mipiGroup: number | null;
}

/** MIPI CSI-2 RAW packing group sizes (pixels per group) for the common RAW depths. */
const MIPI_GROUP: Record<number, number> = { 6: 4, 7: 8, 8: 1, 10: 4, 12: 2, 14: 4, 16: 1, 20: 2 };

/** Compare packed vs whole-byte container vs 8-bit storage for an N-bit image. */
export function packingComparison(width: number, height: number, bitDepth: number): PackingComparison {
  assertPositiveInt('Width', width);
  assertPositiveInt('Height', height);
  assertPositiveInt('Bit depth', bitDepth);
  if (bitDepth > 32) throw new Error('Bit depth must be ≤ 32');
  const pixels = width * height;
  const containerBits = bitDepth <= 8 ? 8 : bitDepth <= 16 ? 16 : 32;
  const packedBytes = Math.ceil((pixels * bitDepth) / 8);
  const containerBytes = (pixels * containerBits) / 8;
  return {
    pixels,
    bitDepth,
    packedBytes,
    containerBytes,
    containerBits,
    eightBitBytes: pixels,
    paddingBitsPerPixel: containerBits - bitDepth,
    savingPercent: (1 - packedBytes / containerBytes) * 100,
    containerOverhead: containerBytes / packedBytes,
    mipiGroup: MIPI_GROUP[bitDepth] ?? null,
  };
}
