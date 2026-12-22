import { assertNonNegative, assertPositive } from './validate';

/**
 * GUM-style (JCGM 100:2008) uncertainty budget helpers.
 * Type B conversions from a half-width bound a to a standard uncertainty u:
 *   rectangular  u = a/√3     (equal probability inside ±a)
 *   U-shaped     u = a/√2     (sinusoidal vibration, arcsine distribution)
 *   triangular   u = a/√6
 * Quantisation of width q: u = q/√12 (rectangular with a = q/2).
 * Uncorrelated contributors combine by root-sum-of-squares.
 */

export const rectangular = (a: number) => (assertNonNegative('Half-width', a), a / Math.sqrt(3));
export const uShaped = (a: number) => (assertNonNegative('Amplitude', a), a / Math.SQRT2);
export const triangular = (a: number) => (assertNonNegative('Half-width', a), a / Math.sqrt(6));
export const quantisation = (q: number) => (assertNonNegative('Quantisation step', q), q / Math.sqrt(12));

/** Thermal expansion bound ΔL = α·L·ΔT. α in ppm/K (= µm/m/K), L in mm, ΔT in K → µm. */
export function thermalExpansionUm(alphaPpmPerK: number, lengthMm: number, deltaTK: number): number {
  assertNonNegative('Expansion coefficient', alphaPpmPerK);
  assertNonNegative('Length', lengthMm);
  assertNonNegative('Temperature change', Math.abs(deltaTK));
  return alphaPpmPerK * 1e-6 * lengthMm * Math.abs(deltaTK) * 1000;
}

export interface Contributor {
  name: string;
  /** Standard uncertainty (any consistent unit). */
  u: number;
}

export interface Budget {
  contributors: (Contributor & { variance: number; share: number })[];
  /** Combined standard uncertainty u_c = √Σu². */
  uc: number;
  /** Expanded uncertainty U = k·u_c. */
  U: number;
  k: number;
  /** Name of the largest contributor. */
  dominant: string;
}

export function combine(contributors: Contributor[], k: number): Budget {
  assertPositive('Coverage factor k', k);
  for (const c of contributors) assertNonNegative(`Uncertainty "${c.name}"`, c.u);
  const total = contributors.reduce((s, c) => s + c.u * c.u, 0);
  const uc = Math.sqrt(total);
  const rows = contributors.map((c) => ({ ...c, variance: c.u * c.u, share: total > 0 ? (c.u * c.u) / total : 0 }));
  const dominant = rows.reduce((a, b) => (b.variance > a.variance ? b : a), rows[0] ?? { name: '—', variance: 0 }).name;
  return { contributors: rows, uc, U: k * uc, k, dominant };
}

export type TurVerdict = 'excellent' | 'acceptable' | 'marginal' | 'insufficient';

/** Test uncertainty ratio = tolerance half-width / expanded uncertainty. */
export function tur(toleranceHalfWidth: number, expandedU: number): { ratio: number; verdict: TurVerdict } {
  assertPositive('Tolerance', toleranceHalfWidth);
  assertNonNegative('Expanded uncertainty', expandedU);
  const ratio = expandedU === 0 ? Infinity : toleranceHalfWidth / expandedU;
  const verdict: TurVerdict = ratio >= 10 ? 'excellent' : ratio >= 4 ? 'acceptable' : ratio >= 3 ? 'marginal' : 'insufficient';
  return { ratio, verdict };
}

export interface VisionBudgetInput {
  /** Object-space pixel size (µm/px). */
  pixelUm: number;
  /** 'pixel' = edges found to the nearest pixel (quantisation); 'subpixel' = σ given in px. */
  edgeMethod: 'pixel' | 'subpixel';
  /** Sub-pixel edge standard deviation (px). */
  subpixelSigmaPx: number;
  /** Number of edges that make up the measurement (2 for a length / width). */
  edges: number;
  /** Calibration standard uncertainty (µm) — from certificate U/k. */
  calibrationUm: number;
  /** Lens distortion residual after correction, max bound (µm). */
  distortionUm: number;
  /** Thermal expansion inputs. */
  alphaPpmPerK: number;
  lengthMm: number;
  deltaTK: number;
  /** Vibration peak amplitude (µm). */
  vibrationUm: number;
  /** Repeatability standard deviation (µm). */
  repeatabilityUm: number;
  k: number;
}

export function visionBudget(i: VisionBudgetInput): Budget & { thermalBoundUm: number; edgeSingleUm: number } {
  assertPositive('Pixel size', i.pixelUm);
  assertPositive('Edges', i.edges);
  const edgeSingleUm = i.edgeMethod === 'pixel' ? quantisation(i.pixelUm) : (assertNonNegative('Sub-pixel σ', i.subpixelSigmaPx), i.subpixelSigmaPx * i.pixelUm);
  const thermalBoundUm = thermalExpansionUm(i.alphaPpmPerK, i.lengthMm, i.deltaTK);
  const budget = combine(
    [
      { name: i.edgeMethod === 'pixel' ? 'Pixel quantisation' : 'Sub-pixel edge', u: edgeSingleUm * Math.sqrt(i.edges) },
      { name: 'Calibration', u: i.calibrationUm },
      { name: 'Distortion residual', u: rectangular(i.distortionUm) },
      { name: 'Thermal expansion', u: rectangular(thermalBoundUm) },
      { name: 'Vibration', u: uShaped(i.vibrationUm) },
      { name: 'Repeatability', u: i.repeatabilityUm },
    ],
    i.k,
  );
  return { ...budget, thermalBoundUm, edgeSingleUm };
}
