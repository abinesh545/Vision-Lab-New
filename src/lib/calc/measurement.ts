import { assertNonNegative, assertPositive } from './validate';

/* ------------------------------------------------------------ Speed units */

export type SpeedUnit = 'mm/s' | 'm/s' | 'm/min';

export const SPEED_UNITS: { value: SpeedUnit; label: string; toMmPerS: number }[] = [
  { value: 'mm/s', label: 'mm/s', toMmPerS: 1 },
  { value: 'm/s', label: 'm/s', toMmPerS: 1000 },
  { value: 'm/min', label: 'm/min', toMmPerS: 1000 / 60 },
];

export function speedToMmPerS(value: number, unit: SpeedUnit | string): number {
  const u = SPEED_UNITS.find((s) => s.value === unit);
  if (!u) throw new Error(`Unknown speed unit: ${unit}`);
  return value * u.toMmPerS;
}

export function speedFromMmPerS(mmPerS: number, unit: SpeedUnit | string): number {
  const u = SPEED_UNITS.find((s) => s.value === unit);
  if (!u) throw new Error(`Unknown speed unit: ${unit}`);
  return mmPerS / u.toMmPerS;
}

/* ------------------------------------------------------- Pixel ↔ mm scale */

export interface PixelScale {
  /** Object-space sampling distance (mm per pixel). */
  mmPerPx: number;
  umPerPx: number;
  pxPerMm: number;
}

export function pixelScale(fovMm: number, pixels: number): PixelScale {
  assertPositive('Field of view', fovMm);
  assertPositive('Pixel count', pixels);
  const mmPerPx = fovMm / pixels;
  return { mmPerPx, umPerPx: mmPerPx * 1000, pxPerMm: 1 / mmPerPx };
}

/** FOV covered by `pixels` at a given sampling distance. */
export function fovFromScale(mmPerPx: number, pixels: number): number {
  assertPositive('mm per pixel', mmPerPx);
  assertPositive('Pixel count', pixels);
  return mmPerPx * pixels;
}

/** Minimum whole number of pixels to cover `fovMm` at no worse than `mmPerPx`. */
export function pixelsForScale(fovMm: number, mmPerPx: number): { exact: number; required: number } {
  assertPositive('Field of view', fovMm);
  assertPositive('mm per pixel', mmPerPx);
  const exact = fovMm / mmPerPx;
  // Guard against floating noise such as 15/0.015 = 1000.0000000000001.
  const required = Math.ceil(exact - 1e-9);
  return { exact, required };
}

/* --------------------------------------------------------- Spatial sampling */

export interface SamplingInput {
  /** FOV along the analysed axis (mm). */
  fovMm: number;
  /** Smallest feature that must be detected (mm). */
  featureMm: number;
  /** Pixels across the smallest feature (≥ 2 Nyquist, 3–4 for robust detection). */
  pxPerFeature: number;
  /** Measurement tolerance (mm). Use the full tolerance band you must discriminate. */
  toleranceMm: number;
  /** Tolerance-to-resolution ratio (rule of thumb 10:1). */
  ratio: number;
  /** Achievable repeatable edge precision in pixels (1 = whole pixel, 0.1 = 1/10 px). */
  subpixelPx: number;
}

export interface SamplingResult {
  /** Pixel size needed for detection (mm/px). */
  detectionMmPerPx: number;
  detectionPixels: number;
  /** Measurement resolution needed = tolerance / ratio (mm). */
  measurementResolutionMm: number;
  /** Pixel size needed for measurement = (tolerance/ratio)/subpixel (mm/px). */
  measurementMmPerPx: number;
  measurementPixels: number;
  /** Governing requirement. */
  requiredPixels: number;
  requiredMmPerPx: number;
  governedBy: 'detection' | 'measurement';
}

export function spatialSampling(i: SamplingInput): SamplingResult {
  assertPositive('Field of view', i.fovMm);
  assertPositive('Feature size', i.featureMm);
  assertPositive('Pixels per feature', i.pxPerFeature);
  assertPositive('Tolerance', i.toleranceMm);
  assertPositive('Tolerance-to-resolution ratio', i.ratio);
  assertPositive('Sub-pixel precision', i.subpixelPx);
  const detectionMmPerPx = i.featureMm / i.pxPerFeature;
  const measurementResolutionMm = i.toleranceMm / i.ratio;
  const measurementMmPerPx = measurementResolutionMm / i.subpixelPx;
  const detectionPixels = pixelsForScale(i.fovMm, detectionMmPerPx).required;
  const measurementPixels = pixelsForScale(i.fovMm, measurementMmPerPx).required;
  const governedBy = measurementPixels > detectionPixels ? 'measurement' : 'detection';
  return {
    detectionMmPerPx,
    detectionPixels,
    measurementResolutionMm,
    measurementMmPerPx,
    measurementPixels,
    requiredPixels: Math.max(detectionPixels, measurementPixels),
    requiredMmPerPx: Math.min(detectionMmPerPx, measurementMmPerPx),
    governedBy,
  };
}

export interface CapabilityResult {
  mmPerPx: number;
  /** Smallest detectable feature = pxPerFeature × mm/px. */
  minFeatureMm: number;
  /** Smallest tolerance that can be verified = ratio × subpixel × mm/px. */
  minToleranceMm: number;
}

/** Reverse of spatialSampling: what does an existing camera/FOV combination support? */
export function samplingCapability(fovMm: number, pixels: number, pxPerFeature: number, ratio: number, subpixelPx: number): CapabilityResult {
  const { mmPerPx } = pixelScale(fovMm, pixels);
  assertPositive('Pixels per feature', pxPerFeature);
  assertPositive('Tolerance-to-resolution ratio', ratio);
  assertPositive('Sub-pixel precision', subpixelPx);
  return { mmPerPx, minFeatureMm: pxPerFeature * mmPerPx, minToleranceMm: ratio * subpixelPx * mmPerPx };
}

/* ------------------------------------------------------------- Motion blur */

export interface BlurResult {
  blurMm: number;
  blurPx: number;
}

/** Blur during exposure: b = v·t (mm) and b/(mm/px) (px). speed in mm/s, exposure in s. */
export function motionBlur(speedMmPerS: number, exposureS: number, mmPerPx: number): BlurResult {
  assertNonNegative('Speed', speedMmPerS);
  assertNonNegative('Exposure', exposureS);
  assertPositive('mm per pixel', mmPerPx);
  const blurMm = speedMmPerS * exposureS;
  return { blurMm, blurPx: blurMm / mmPerPx };
}

/** Longest exposure (s) that keeps blur ≤ allowedPx. */
export function maxExposureForBlur(speedMmPerS: number, allowedPx: number, mmPerPx: number): number {
  assertPositive('Speed', speedMmPerS);
  assertPositive('Allowed blur', allowedPx);
  assertPositive('mm per pixel', mmPerPx);
  return (allowedPx * mmPerPx) / speedMmPerS;
}

/** Highest speed (mm/s) that keeps blur ≤ allowedPx at a given exposure (s). */
export function maxSpeedForBlur(exposureS: number, allowedPx: number, mmPerPx: number): number {
  assertPositive('Exposure', exposureS);
  assertPositive('Allowed blur', allowedPx);
  assertPositive('mm per pixel', mmPerPx);
  return (allowedPx * mmPerPx) / exposureS;
}
