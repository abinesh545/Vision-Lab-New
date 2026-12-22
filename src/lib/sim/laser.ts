/**
 * Laser-line profiling (sheet-of-light) on a conveyor.
 * x = travel (scan) direction, y = along the laser line, z = height (mm).
 * The object moves under a fixed laser plane at speed v; the sensor captures a
 * profile at rate fs, so profiles are spaced by the pitch p = v / fs.
 * Ideal triangulation: every laser point is measured exactly unless it is
 * hidden from the camera (optional occlusion model below).
 */

export type Shape = 'box' | 'cylinder' | 'wedge' | 'step';

/** Object footprint (mm): x ∈ [OBJ_X0, OBJ_X1], |y| ≤ OBJ_HALF_W. */
export const OBJ_X0 = 20;
export const OBJ_X1 = 80;
export const OBJ_HALF_W = 20;
/** Field of view along the laser line (mm). */
export const FIELD_W = 80;
export const MAX_H = 50;

export function heightAt(shape: Shape, x: number, y: number): number {
  if (Math.abs(y) > OBJ_HALF_W || x < OBJ_X0 || x > OBJ_X1) return 0;
  switch (shape) {
    case 'box':
      return 20;
    case 'cylinder': {
      // Cylinder lying on the belt, axis along y, radius 25 mm, centred at x = 50.
      const r = 25;
      const dx = x - 50;
      return Math.abs(dx) <= r ? r + Math.sqrt(r * r - dx * dx) : 0;
    }
    case 'wedge':
      return (30 * (x - OBJ_X0)) / (OBJ_X1 - OBJ_X0);
    case 'step':
      return x < 50 ? 10 : 25;
  }
}

/**
 * Camera views the laser line from the +x side at `angleDeg` from the laser
 * plane (triangulation angle). A surface point is occluded if the line of sight
 * toward the camera passes below the surface anywhere downstream.
 */
export function isOccluded(shape: Shape, x: number, y: number, angleDeg: number): boolean {
  const a = (angleDeg * Math.PI) / 180;
  if (a <= 0) return false;
  const z0 = heightAt(shape, x, y);
  const dx = Math.sin(a);
  const dz = Math.cos(a);
  for (let s = 0.25; z0 + s * dz <= MAX_H; s += 0.25) {
    if (heightAt(shape, x + s * dx, y) > z0 + s * dz + 1e-9) return true;
  }
  return false;
}

export interface ScanParams {
  shape: Shape;
  /** Conveyor speed (mm/s). */
  speed: number;
  /** Profile rate (Hz). */
  rate: number;
  /** Scan length along x (mm). */
  scanLength: number;
  /** Laser points per profile. */
  pointsPerProfile: number;
  occlusion: boolean;
  angleDeg: number;
  /** Bytes transmitted per point (e.g. 2 for a 16-bit Z value). */
  bytesPerPoint: number;
}

export interface Point3 {
  x: number;
  y: number;
  z: number;
}

/** Pitch between profiles (mm). Zero speed → 0 (every profile lands on the same line). */
export const pitch = (speed: number, rate: number) => (rate > 0 ? Math.max(0, speed) / rate : Infinity);

/** Profile rate needed for a desired pitch at a given speed. */
export const rateForPitch = (speed: number, pitchMm: number) => (pitchMm > 0 ? Math.max(0, speed) / pitchMm : Infinity);

/** Profiles that fit in the scan length (∞ when the object never moves). */
export function profileCount(scanLength: number, p: number): number {
  if (!(scanLength >= 0)) return 0;
  if (!(p > 0)) return Infinity;
  if (!Number.isFinite(p)) return 1;
  return Math.floor(scanLength / p + 1e-9) + 1;
}

/** One profile at travel position x: N points across the field, occluded points omitted. */
export function profileAt(s: ScanParams, x: number): Point3[] {
  const n = Math.max(1, Math.floor(s.pointsPerProfile));
  const pts: Point3[] = [];
  for (let i = 0; i < n; i++) {
    const y = n === 1 ? 0 : -FIELD_W / 2 + (FIELD_W * i) / (n - 1);
    if (s.occlusion && isOccluded(s.shape, x, y, s.angleDeg)) continue;
    pts.push({ x, y, z: heightAt(s.shape, x, y) });
  }
  return pts;
}

export interface ScanSummary {
  pitch: number;
  profiles: number;
  /** Total laser points before occlusion. */
  points: number;
  pointsPerSecond: number;
  bytesPerSecond: number;
  scanTime: number;
  /** Spacing of points along the line (mm). */
  lateralSpacing: number;
}

export function scanSummary(s: ScanParams): ScanSummary {
  const p = pitch(s.speed, s.rate);
  const profiles = profileCount(s.scanLength, p);
  const n = Math.max(1, Math.floor(s.pointsPerProfile));
  return {
    pitch: p,
    profiles,
    points: profiles * n,
    pointsPerSecond: s.rate * n,
    bytesPerSecond: s.rate * n * s.bytesPerPoint,
    scanTime: s.speed > 0 ? s.scanLength / s.speed : Infinity,
    lateralSpacing: n > 1 ? FIELD_W / (n - 1) : FIELD_W,
  };
}

/** Number of profiles captured after time t (s) since the scan started. */
export function profilesAtTime(s: ScanParams, t: number): number {
  const total = profileCount(s.scanLength, pitch(s.speed, s.rate));
  if (t < 0) return 0;
  return Math.min(total, Math.floor(t * s.rate + 1e-9) + 1);
}

/** Point cloud of the first `count` profiles. */
export function pointCloud(s: ScanParams, count: number): Point3[] {
  const p = pitch(s.speed, s.rate);
  const out: Point3[] = [];
  const n = Number.isFinite(count) ? count : 0;
  for (let i = 0; i < n; i++) out.push(...profileAt(s, Number.isFinite(p) ? i * p : 0));
  return out;
}
