import { assertPositive } from './validate';

/**
 * Thin-lens (paraxial, Gaussian) optics for machine-vision lens selection.
 *
 * Conventions (all distances in mm, positive real-object / real-image):
 *   1/f = 1/u + 1/v,  m = v/u = s/FOV  (|m|, image inversion ignored)
 *   u = object distance from the front principal plane
 *   v = image distance from the rear principal plane
 *   s = sensor dimension, FOV = object-side field dimension (same axis)
 *
 * Useful closed forms: u = f(1+m)/m,  v = f(1+m),  f = u·m/(1+m) = u·s/(FOV+s).
 */

export interface Conjugates {
  /** Focal length (mm). */
  f: number;
  /** Object distance u (mm). */
  u: number;
  /** Image distance v (mm). */
  v: number;
  /** Magnification m = v/u (dimensionless). */
  m: number;
}

/** Magnification from sensor dimension and FOV on the same axis. */
export function magnificationFromSizes(sensorMm: number, fovMm: number): number {
  assertPositive('Sensor size', sensorMm);
  assertPositive('Field of view', fovMm);
  return sensorMm / fovMm;
}

/** Thin-lens conjugates from focal length and object distance (u must exceed f for a real image). */
export function conjugatesFromFU(f: number, u: number): Conjugates {
  assertPositive('Focal length', f);
  assertPositive('Object distance', u);
  if (!(u > f)) throw new Error('Object distance must be greater than the focal length for a real image');
  const v = (f * u) / (u - f);
  return { f, u, v, m: f / (u - f) };
}

/** Thin-lens conjugates from focal length and magnification. */
export function conjugatesFromFM(f: number, m: number): Conjugates {
  assertPositive('Focal length', f);
  assertPositive('Magnification', m);
  return { f, m, u: (f * (1 + m)) / m, v: f * (1 + m) };
}

/** Thin-lens conjugates from object and image distance. */
export function conjugatesFromUV(u: number, v: number): Conjugates {
  assertPositive('Object distance', u);
  assertPositive('Image distance', v);
  return { u, v, m: v / u, f: (u * v) / (u + v) };
}

export interface FocalLengthResult {
  m: number;
  /** Thin-lens focal length f = u·m/(1+m). */
  f: number;
  /** Pinhole approximation f ≈ u·s/FOV (valid when FOV ≫ s, i.e. m ≪ 1). */
  fPinhole: number;
  /** Image distance v = u·m. */
  v: number;
}

/** Required focal length for a given object distance, sensor size and FOV. */
export function focalLength(objectDistance: number, sensorMm: number, fovMm: number): FocalLengthResult {
  assertPositive('Object distance', objectDistance);
  const m = magnificationFromSizes(sensorMm, fovMm);
  return { m, f: (objectDistance * m) / (1 + m), fPinhole: (objectDistance * sensorMm) / fovMm, v: objectDistance * m };
}

export interface FovResult {
  m: number;
  /** Thin-lens FOV = s/m = s(u−f)/f. */
  fov: number;
  /** Pinhole approximation FOV ≈ s·u/f. */
  fovPinhole: number;
  v: number;
}

/** Field of view along one axis from sensor size, focal length and object distance. */
export function fieldOfView(sensorMm: number, f: number, objectDistance: number): FovResult {
  assertPositive('Sensor size', sensorMm);
  const c = conjugatesFromFU(f, objectDistance);
  return { m: c.m, fov: sensorMm / c.m, fovPinhole: (sensorMm * objectDistance) / f, v: c.v };
}

export interface DistanceResult {
  m: number;
  /** Object distance u = f(1+m)/m. */
  u: number;
  /** Image distance v = f(1+m). */
  v: number;
  /** Pinhole approximation u ≈ f·FOV/s. */
  uPinhole: number;
  /** Extension beyond infinity focus: v − f = f·m. */
  extension: number;
}

/** Object distance that yields a desired FOV with a given lens and sensor. */
export function objectDistance(f: number, sensorMm: number, fovMm: number): DistanceResult {
  assertPositive('Focal length', f);
  const m = magnificationFromSizes(sensorMm, fovMm);
  return { m, u: (f * (1 + m)) / m, v: f * (1 + m), uPinhole: (f * fovMm) / sensorMm, extension: f * m };
}

/** Full angular field of view (degrees) for a sensor dimension and an image distance (v = f at infinity focus). */
export function angularFovDeg(sensorMm: number, imageDistance: number): number {
  assertPositive('Sensor size', sensorMm);
  assertPositive('Image distance', imageDistance);
  return (2 * Math.atan(sensorMm / (2 * imageDistance)) * 180) / Math.PI;
}

/** Sensor dimension from pixel count and pixel pitch (µm). */
export function sensorSizeFromPixels(pixels: number, pitchUm: number): number {
  assertPositive('Pixel count', pixels);
  assertPositive('Pixel pitch', pitchUm);
  return (pixels * pitchUm) / 1000;
}
