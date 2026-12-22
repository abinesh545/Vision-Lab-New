/**
 * Rectified (parallel-axis) pinhole stereo, top-down (X–Z plane).
 * Left camera centre at X = −B/2, right at +B/2, both looking along +Z.
 * Image coordinate x = f·(X − Xc)/Z; disparity d = xL − xR = f·B/Z.
 * Units: B, X, Z in mm; f in pixels unless stated.
 */

export interface StereoInput {
  /** Baseline (mm). */
  B: number;
  /** Focal length (mm). */
  fMm: number;
  /** Pixel pitch (µm). */
  pitchUm: number;
  /** Object lateral position (mm). */
  X: number;
  /** Object depth (mm). */
  Z: number;
  /** Disparity uncertainty (px), e.g. 0.25 for sub-pixel matching. */
  dd: number;
  /** Maximum disparity search range (px). */
  dMax: number;
  /** Sensor width (px), for the visibility check. */
  widthPx: number;
}

export const focalPx = (fMm: number, pitchUm: number) => (fMm * 1000) / pitchUm;

export const disparityPx = (fPx: number, B: number, Z: number) => (fPx * B) / Z;

export const depthFromDisparity = (fPx: number, B: number, d: number) => (d > 0 ? (fPx * B) / d : Infinity);

/** First-order depth error ΔZ ≈ Z²·Δd / (f·B). */
export const depthError = (fPx: number, B: number, Z: number, dd: number) => (Z * Z * dd) / (fPx * B);

/** Closest measurable depth for a disparity search range dMax: Z_min = f·B/dMax. */
export const minDepth = (fPx: number, B: number, dMax: number) => (dMax > 0 ? (fPx * B) / dMax : Infinity);

export interface StereoResult {
  fPx: number;
  /** Image x of the point in left/right image, px from the principal point. */
  xL: number;
  xR: number;
  d: number;
  zFromD: number;
  /** Linearised depth uncertainty (mm). */
  dz: number;
  /** Exact depth interval for d ± Δd (mm); far is ∞ if d ≤ Δd. */
  zNear: number;
  zFar: number;
  zMin: number;
  /** Point is inside both images' horizontal field of view. */
  visible: boolean;
  /** Depth resolution relative to depth (%). */
  dzPct: number;
}

export function stereo(p: StereoInput): StereoResult {
  if (!(p.B > 0) || !(p.fMm > 0) || !(p.pitchUm > 0) || !(p.Z > 0)) throw new Error('B, f, pitch and Z must be positive');
  const fPx = focalPx(p.fMm, p.pitchUm);
  const xL = (fPx * (p.X + p.B / 2)) / p.Z;
  const xR = (fPx * (p.X - p.B / 2)) / p.Z;
  const d = xL - xR;
  const half = p.widthPx / 2;
  const dz = depthError(fPx, p.B, p.Z, p.dd);
  return {
    fPx,
    xL,
    xR,
    d,
    zFromD: depthFromDisparity(fPx, p.B, d),
    dz,
    zNear: depthFromDisparity(fPx, p.B, d + p.dd),
    zFar: d - p.dd > 0 ? depthFromDisparity(fPx, p.B, d - p.dd) : Infinity,
    zMin: minDepth(fPx, p.B, p.dMax),
    visible: Math.abs(xL) <= half && Math.abs(xR) <= half,
    dzPct: (dz / p.Z) * 100,
  };
}

/** Depth uncertainty curve samples over [z0, z1]. */
export function depthErrorCurve(fPx: number, B: number, dd: number, z0: number, z1: number, n = 60) {
  const out: { z: number; dz: number; d: number }[] = [];
  for (let i = 0; i < n; i++) {
    const z = z0 + ((z1 - z0) * i) / (n - 1);
    out.push({ z, dz: depthError(fPx, B, z, dd), d: disparityPx(fPx, B, z) });
  }
  return out;
}
