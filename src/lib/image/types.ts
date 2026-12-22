/**
 * Canvas-free image containers used by every algorithm in src/lib/image.
 *
 * `Img` stores interleaved 8-bit samples (1 = gray, 3 = RGB, 4 = RGBA).
 * Floating-point planes (`Float32Array`) are used for RAW / ISP maths.
 */
export interface Img {
  width: number;
  height: number;
  channels: 1 | 3 | 4;
  data: Uint8ClampedArray;
}

export function createImg(width: number, height: number, channels: 1 | 3 | 4): Img {
  return { width, height, channels, data: new Uint8ClampedArray(width * height * channels) };
}

export function cloneImg(img: Img): Img {
  return { width: img.width, height: img.height, channels: img.channels, data: new Uint8ClampedArray(img.data) };
}

/** Clamp an integer coordinate into [0, n-1] (replicate border). */
export const clampIdx = (i: number, n: number) => (i < 0 ? 0 : i >= n ? n - 1 : i);

/**
 * "Reflect-101" border (… 2 1 | 0 1 2 … n-2 n-1 | n-2 n-3 …). It preserves
 * index parity, so it keeps the colour of a Bayer CFA site when mirroring.
 */
export function reflect101(i: number, n: number): number {
  if (n === 1) return 0;
  const period = 2 * (n - 1);
  let m = i % period;
  if (m < 0) m += period;
  return m < n ? m : period - m;
}
