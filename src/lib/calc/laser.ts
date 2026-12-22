import { assertNonNegative, assertPositive } from './validate';

/**
 * Laser-line profiler (sheet-of-light) motion sampling.
 *   pitch Δy = v / f_profile
 *   f_profile = v / Δy
 * Speeds in mm/s, rates in Hz (profiles/s), pitches in mm.
 */

export function profilePitch(speedMmPerS: number, profileRateHz: number): number {
  assertNonNegative('Speed', speedMmPerS);
  assertPositive('Profile rate', profileRateHz);
  return speedMmPerS / profileRateHz;
}

export function requiredProfileRate(speedMmPerS: number, pitchMm: number): number {
  assertNonNegative('Speed', speedMmPerS);
  assertPositive('Pitch', pitchMm);
  return speedMmPerS / pitchMm;
}

export function maxSpeedForPitch(pitchMm: number, profileRateHz: number): number {
  assertPositive('Pitch', pitchMm);
  assertPositive('Profile rate', profileRateHz);
  return pitchMm * profileRateHz;
}

export type DividerRounding = 'floor' | 'round' | 'ceil';

export interface EncoderTriggerInput {
  speedMmPerS: number;
  targetPitchMm: number;
  /** Encoder signal periods (lines) per mm of travel on channel A. */
  pulsesPerMm: number;
  /** Edge evaluation: 1 (A rising), 2 (A both edges), 4 (quadrature A+B both edges). */
  edgeMultiplier: number;
  rounding: DividerRounding;
}

export interface EncoderTriggerResult {
  /** Counts per mm after the edge multiplier. */
  countsPerMm: number;
  /** Ideal (non-integer) counts per profile. */
  idealDivider: number;
  /** Integer divider programmed in the trigger unit (≥ 1). */
  divider: number;
  /** Pitch actually achieved = divider / countsPerMm. */
  actualPitchMm: number;
  /** Profile rate at the given speed. */
  profileRateHz: number;
  /** Encoder channel-A signal frequency at the given speed. */
  encoderFreqHz: number;
  /** Count rate after the edge multiplier. */
  countRateHz: number;
  /** Encoder-limited finest pitch = 1 / countsPerMm. */
  minPitchMm: number;
}

export function encoderTrigger(i: EncoderTriggerInput): EncoderTriggerResult {
  assertNonNegative('Speed', i.speedMmPerS);
  assertPositive('Target pitch', i.targetPitchMm);
  assertPositive('Encoder pulses per mm', i.pulsesPerMm);
  if (![1, 2, 4].includes(i.edgeMultiplier)) throw new Error('Edge multiplier must be 1, 2 or 4');
  const countsPerMm = i.pulsesPerMm * i.edgeMultiplier;
  const idealDivider = i.targetPitchMm * countsPerMm;
  // Tolerate floating noise (e.g. 0.1 × 40 = 4.000000000000001).
  const snapped = Math.abs(idealDivider - Math.round(idealDivider)) < 1e-9 ? Math.round(idealDivider) : idealDivider;
  const raw = i.rounding === 'floor' ? Math.floor(snapped) : i.rounding === 'ceil' ? Math.ceil(snapped) : Math.round(snapped);
  if (raw < 1) throw new Error('Encoder is too coarse for this pitch: fewer than 1 count per profile');
  const divider = raw;
  const actualPitchMm = divider / countsPerMm;
  return {
    countsPerMm,
    idealDivider,
    divider,
    actualPitchMm,
    profileRateHz: i.speedMmPerS / actualPitchMm,
    encoderFreqHz: i.speedMmPerS * i.pulsesPerMm,
    countRateHz: i.speedMmPerS * countsPerMm,
    minPitchMm: 1 / countsPerMm,
  };
}
