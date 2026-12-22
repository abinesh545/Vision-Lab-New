/**
 * Paraxial thin-lens model (all distances in mm).
 *
 * Sign convention (real-is-positive): the object sits a distance `u` > 0 to the
 * left of the lens; a real image forms a distance `v` > 0 to the right.
 * Gaussian lens equation 1/f = 1/u + 1/v, lateral magnification m = −v/u.
 * A negative v denotes a virtual image on the object side (u < f).
 */

export interface ThinLensImage {
  /** Image distance (mm). Infinity when u = f, negative for a virtual image. */
  v: number;
  /** Lateral magnification −v/u (−∞ when u = f). */
  m: number;
  kind: 'real' | 'virtual' | 'infinity';
}

export function thinLensImage(f: number, u: number): ThinLensImage {
  if (!(f > 0)) throw new Error('Focal length must be positive');
  if (!(u > 0)) throw new Error('Object distance must be positive');
  const den = u - f;
  if (Math.abs(den) < 1e-9 * Math.max(1, f)) return { v: Infinity, m: -Infinity, kind: 'infinity' };
  const v = (u * f) / den;
  return { v, m: -v / u, kind: v > 0 ? 'real' : 'virtual' };
}

/**
 * Geometric blur-spot diameter on a sensor at distance `s` behind the lens for
 * an on-axis point whose (ideal) image lies at `v`, for aperture diameter D.
 * The cone of rays converging to v has diameter D·|1 − s/v| at the sensor —
 * equal to D·|s − v|/v for a real image, D for a collimated beam (v = ∞) and
 * D·(1 + s/|v|) for a diverging (virtual-image) beam.
 */
export function blurDiameter(D: number, v: number, s: number): number {
  if (!(D > 0)) return 0;
  if (!Number.isFinite(v)) return D;
  return D * Math.abs(1 - s / v);
}

export interface DepthOfField {
  /** Object distance that is exactly in focus for this sensor position (∞ if s ≤ f). */
  focus: number;
  /** Nearest object distance whose blur ≤ CoC (mm); null if nothing is acceptably sharp. */
  near: number | null;
  /** Farthest object distance whose blur ≤ CoC (mm); Infinity when unbounded. */
  far: number;
  /** far − near (Infinity when far is unbounded). */
  depth: number;
  /** Hyperfocal distance for this f, D, CoC: H = f·D/c + f (mm). */
  hyperfocal: number;
}

/**
 * Exact geometric depth of field for a thin lens with the sensor fixed at `s`.
 * Blur of an object at x: c(x) = D·|1 − s/f + s/x|. Requiring c ≤ coc gives
 * a band for 1/x, solved in closed form below. This reduces to the classical
 * near/far formulas when s is the conjugate of the focus distance.
 */
export function depthOfField(f: number, D: number, s: number, coc: number): DepthOfField {
  if (!(f > 0) || !(s > 0)) throw new Error('f and s must be positive');
  const focus = s > f ? (s * f) / (s - f) : Infinity;
  const hyperfocal = D > 0 && coc > 0 ? (f * D) / coc + f : Infinity;
  if (!(D > 0)) return { focus, near: 0, far: Infinity, depth: Infinity, hyperfocal };
  const k = 1 - s / f;
  const r = Math.max(0, coc) / D;
  const hiInv = (r - k) / s; // largest admissible 1/x
  const loInv = (-r - k) / s; // smallest admissible 1/x
  if (hiInv <= 0) return { focus, near: null, far: Infinity, depth: 0, hyperfocal };
  const near = 1 / hiInv;
  const far = loInv > 0 ? 1 / loInv : Infinity;
  return { focus, near, far, depth: far - near, hyperfocal };
}

export interface BenchInput {
  /** Focal length (mm). */
  f: number;
  /** Object distance (mm). */
  u: number;
  /** Lens-to-sensor distance (mm). */
  s: number;
  /** Aperture diameter (mm); 0 = pinhole limit. */
  D: number;
  /** Object height above the axis (mm). */
  h: number;
  /** Sensor height (full, mm), centred on the optical axis. */
  sensorH: number;
  /** Pixel pitch (µm). */
  pitchUm: number;
  /** Acceptable circle of confusion (mm), usually 1–2 pixel pitches. */
  coc: number;
}

export interface BenchResult extends ThinLensImage {
  /** Image height at the conjugate plane, m·h (mm). */
  imageH: number;
  /** Where the chief ray (through the lens centre) hits the sensor: −h·s/u (mm). */
  sensorHitH: number;
  /** True if the (chief-ray) image point lies on the sensor. */
  fits: boolean;
  /** Defocus Δ = s − v (mm); NaN for no real image. */
  defocus: number;
  /** Geometric blur-spot diameter on the sensor (mm). */
  blur: number;
  /** Blur expressed in pixels. */
  blurPx: number;
  fNumber: number;
  dof: DepthOfField;
  /** Half-height of the object field imaged onto the sensor (mm). */
  fieldHalfH: number;
}

export function opticalBench(p: BenchInput): BenchResult {
  const img = thinLensImage(p.f, p.u);
  const blur = blurDiameter(p.D, img.v, p.s);
  const sensorHitH = (-p.h * p.s) / p.u;
  return {
    ...img,
    imageH: Number.isFinite(img.m) ? img.m * p.h : -Infinity,
    sensorHitH,
    fits: Math.abs(sensorHitH) <= p.sensorH / 2,
    defocus: img.kind === 'real' ? p.s - img.v : NaN,
    blur,
    blurPx: blur / (p.pitchUm / 1000),
    fNumber: p.D > 0 ? p.f / p.D : Infinity,
    dof: depthOfField(p.f, p.D, p.s, p.coc),
    fieldHalfH: ((p.sensorH / 2) * p.u) / p.s,
  };
}

/** Height (y) of a ray at x, given two points it passes through. */
export const rayAt = (x0: number, y0: number, x1: number, y1: number, x: number) =>
  x1 === x0 ? y0 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
