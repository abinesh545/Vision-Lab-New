import { assertNonNegative, assertPositive, assertPositiveInt } from './validate';

/** D-PHY per-lane maximum HS rates by spec version (bit/s). */
export const DPHY_VERSIONS = [
  { id: 'v1.1', maxLaneBitsPerS: 1.5e9 },
  { id: 'v1.2', maxLaneBitsPerS: 2.5e9 },
  { id: 'v2.1', maxLaneBitsPerS: 4.5e9 },
] as const;

export interface MipiDemandInput {
  width: number;
  height: number;
  bitsPerPixel: number;
  fps: number;
  /** Blanking + packet header/footer + LP-transition overhead, percent ≥ 0. */
  overheadPct?: number;
}

export interface MipiDemand {
  /** Pure pixel payload, bit/s. */
  payloadBitsPerS: number;
  /** Incl. overhead, bit/s. */
  requiredBitsPerS: number;
}

export function mipiDemand(i: MipiDemandInput): MipiDemand {
  assertPositive('width', i.width);
  assertPositive('height', i.height);
  assertPositive('bits per pixel', i.bitsPerPixel);
  assertPositive('fps', i.fps);
  const oh = i.overheadPct ?? 0;
  assertNonNegative('overhead', oh);
  const payloadBitsPerS = i.width * i.height * i.bitsPerPixel * i.fps;
  return { payloadBitsPerS, requiredBitsPerS: payloadBitsPerS * (1 + oh / 100) };
}

/** Minimum whole number of lanes at `laneBitsPerS`. */
export function lanesRequired(requiredBitsPerS: number, laneBitsPerS: number): number {
  assertPositive('required rate', requiredBitsPerS);
  assertPositive('lane rate', laneBitsPerS);
  return Math.ceil(requiredBitsPerS / laneBitsPerS - 1e-12);
}

/** Per-lane rate needed when spreading over `lanes` lanes. */
export function laneRateRequired(requiredBitsPerS: number, lanes: number): number {
  assertPositive('required rate', requiredBitsPerS);
  assertPositiveInt('lanes', lanes);
  return requiredBitsPerS / lanes;
}

/** Max fps for a given lane configuration. */
export function mipiMaxFps(width: number, height: number, bitsPerPixel: number, lanes: number, laneBitsPerS: number, overheadPct = 0): number {
  assertPositive('width', width);
  assertPositive('height', height);
  assertPositive('bits per pixel', bitsPerPixel);
  assertPositiveInt('lanes', lanes);
  assertPositive('lane rate', laneBitsPerS);
  assertNonNegative('overhead', overheadPct);
  return (lanes * laneBitsPerS) / (width * height * bitsPerPixel * (1 + overheadPct / 100));
}
