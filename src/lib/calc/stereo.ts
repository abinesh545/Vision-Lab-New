import { assertPositive } from './validate';

/**
 * Rectified, parallel-axis pinhole stereo model.
 *   Z = f_px · B / d          (Z and B in the same length unit, d in px)
 *   ΔZ = Z² · Δd / (f_px · B) (first-order error propagation of the above)
 */

/** Focal length in pixels from focal length (mm) and pixel pitch (µm). */
export function focalLengthPx(fMm: number, pitchUm: number): number {
  assertPositive('Focal length', fMm);
  assertPositive('Pixel pitch', pitchUm);
  return fMm / (pitchUm / 1000);
}

/** Focal length in pixels from horizontal FOV (deg) and image width (px). */
export function focalLengthPxFromHfov(hfovDeg: number, widthPx: number): number {
  assertPositive('HFOV', hfovDeg);
  assertPositive('Width', widthPx);
  if (hfovDeg >= 180) throw new Error('HFOV must be < 180°');
  return widthPx / 2 / Math.tan(((hfovDeg / 2) * Math.PI) / 180);
}

export function depthFromDisparity(fPx: number, baseline: number, disparityPx: number): number {
  assertPositive('Focal length (px)', fPx);
  assertPositive('Baseline', baseline);
  assertPositive('Disparity', disparityPx);
  return (fPx * baseline) / disparityPx;
}

export function disparityFromDepth(fPx: number, baseline: number, depth: number): number {
  assertPositive('Focal length (px)', fPx);
  assertPositive('Baseline', baseline);
  assertPositive('Depth', depth);
  return (fPx * baseline) / depth;
}

/** Depth resolution ΔZ for a disparity uncertainty Δd (px). */
export function depthUncertainty(fPx: number, baseline: number, depth: number, disparityErrPx: number): number {
  assertPositive('Focal length (px)', fPx);
  assertPositive('Baseline', baseline);
  assertPositive('Depth', depth);
  assertPositive('Disparity uncertainty', disparityErrPx);
  return (depth * depth * disparityErrPx) / (fPx * baseline);
}

/** Largest depth at which ΔZ stays ≤ allowed: Z = √(ΔZ·f·B/Δd). */
export function maxDepthForUncertainty(fPx: number, baseline: number, allowedDz: number, disparityErrPx: number): number {
  assertPositive('Focal length (px)', fPx);
  assertPositive('Baseline', baseline);
  assertPositive('Allowed depth uncertainty', allowedDz);
  assertPositive('Disparity uncertainty', disparityErrPx);
  return Math.sqrt((allowedDz * fPx * baseline) / disparityErrPx);
}

/** Baseline needed for ΔZ at depth Z: B = Z²·Δd/(f·ΔZ). */
export function baselineForUncertainty(fPx: number, depth: number, allowedDz: number, disparityErrPx: number): number {
  assertPositive('Focal length (px)', fPx);
  assertPositive('Depth', depth);
  assertPositive('Allowed depth uncertainty', allowedDz);
  assertPositive('Disparity uncertainty', disparityErrPx);
  return (depth * depth * disparityErrPx) / (fPx * allowedDz);
}
