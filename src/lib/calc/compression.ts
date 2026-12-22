/**
 * Compression ratio, percentage, KB-per-megapixel and JPEG size estimation
 * (calculators 8–11). Sizes are in any consistent byte unit unless stated.
 * KB = 1000 bytes (decimal).
 */
import { assertNonNegative, assertPositive, assertRange } from './validate';

export interface RatioResult {
  /** Compression ratio U / C (e.g. 20 means 20:1). */
  ratio: number;
  /** Size reduction (1 − C/U) × 100 %. */
  reductionPercent: number;
  /** Compressed size as a fraction of the original, C / U. */
  fraction: number;
}

export function compressionRatio(uncompressed: number, compressed: number): RatioResult {
  assertPositive('Uncompressed size', uncompressed);
  assertPositive('Compressed size', compressed);
  const fraction = compressed / uncompressed;
  return { ratio: uncompressed / compressed, reductionPercent: (1 - fraction) * 100, fraction };
}

/** C = U / CR. */
export function compressedFromRatio(uncompressed: number, ratio: number): number {
  assertPositive('Uncompressed size', uncompressed);
  assertPositive('Compression ratio', ratio);
  return uncompressed / ratio;
}

/** U = C · CR. */
export function uncompressedFromRatio(compressed: number, ratio: number): number {
  assertPositive('Compressed size', compressed);
  assertPositive('Compression ratio', ratio);
  return compressed * ratio;
}

/** Bits per pixel of a (compressed) file: 8·bytes / pixels. */
export function bitsPerPixel(bytes: number, pixels: number): number {
  assertPositive('Size', bytes);
  assertPositive('Pixel count', pixels);
  return (bytes * 8) / pixels;
}

/** Reduction % → ratio: CR = 1 / (1 − p/100). p must be < 100. */
export function ratioFromReduction(percent: number): number {
  assertRange('Reduction', percent, -Infinity, 100);
  if (percent >= 100) throw new Error('Reduction must be < 100 %');
  return 1 / (1 - percent / 100);
}

/** C = U (1 − p/100). Negative p means the "compressed" file grew. */
export function compressedFromReduction(uncompressed: number, percent: number): number {
  assertPositive('Original size', uncompressed);
  ratioFromReduction(percent);
  return uncompressed * (1 - percent / 100);
}

/** U = C / (1 − p/100). */
export function originalFromReduction(compressed: number, percent: number): number {
  assertPositive('Compressed size', compressed);
  return compressed * ratioFromReduction(percent);
}

export interface KbPerMpResult {
  megapixels: number;
  kbPerMp: number;
  bitsPerPixel: number;
  bytesPerPixel: number;
}

/** File size (KB, decimal) and resolution → KB per megapixel and bits per pixel. */
export function kbPerMp(fileKB: number, width: number, height: number): KbPerMpResult {
  assertPositive('File size', fileKB);
  assertPositive('Width', width);
  assertPositive('Height', height);
  const pixels = width * height;
  const megapixels = pixels / 1e6;
  return { megapixels, kbPerMp: fileKB / megapixels, bitsPerPixel: (fileKB * 1e3 * 8) / pixels, bytesPerPixel: (fileKB * 1e3) / pixels };
}

export interface JpegEstimate {
  /** Point estimate: density × target MP. */
  estimateKB: number;
  /** Plausible band for the estimate (content/encoder dependent). */
  lowKB: number;
  highKB: number;
  bitsPerPixel: number;
}

/**
 * Linear scaling estimate: S_target ≈ (KB/MP)_ref × MP_target.
 * `spread` (≥ 1) widens a multiplicative uncertainty band [S/spread, S·spread].
 */
export function jpegSizeEstimate(refKbPerMp: number, targetMp: number, spread = 1.5): JpegEstimate {
  assertPositive('Reference density', refKbPerMp);
  assertPositive('Target megapixels', targetMp);
  assertNonNegative('Spread', spread);
  if (spread < 1) throw new Error('Spread factor must be ≥ 1');
  const estimateKB = refKbPerMp * targetMp;
  return { estimateKB, lowKB: estimateKB / spread, highKB: estimateKB * spread, bitsPerPixel: (refKbPerMp * 1e3 * 8) / 1e6 };
}
