/**
 * Ideal N-bit ADC quantisation (calculator 7).
 *
 * Two LSB conventions are in common use:
 *  - "2^N"   : LSB = Vref / 2^N. Full scale Vref maps to code 2^N, which clips to 2^N − 1
 *              (most ADC datasheets: Vref is the transition just above the top code).
 *  - "2^N-1" : LSB = Vref / (2^N − 1). Vref maps exactly to the top code 2^N − 1.
 * Rounding "floor" models a truncating (mid-tread offset) converter; "round" a converter
 * whose transitions sit at ½ LSB.
 */
import { assertFinite, assertPositive, assertPositiveInt } from './validate';

export type AdcConvention = '2^N' | '2^N-1';
export type AdcRounding = 'floor' | 'round';

export interface AdcInput {
  vin: number;
  vref: number;
  bits: number;
  convention?: AdcConvention;
  rounding?: AdcRounding;
}

export interface AdcResult {
  /** Number of codes 2^N. */
  levels: number;
  maxCode: number;
  /** Divisor D: 2^N or 2^N − 1. */
  divisor: number;
  lsb: number;
  /** Unclipped ideal (real-valued) code Vin/LSB. */
  idealCode: number;
  /** Final integer output code after rounding and clipping. */
  code: number;
  clipped: 'none' | 'low' | 'high';
  /** Voltage reconstructed from the code: code × LSB. */
  reconstructed: number;
  /** Vin − reconstructed (meaningful only when not clipped). */
  quantError: number;
  quantErrorLsb: number;
  /** RMS quantisation noise of an ideal converter, LSB/√12. */
  quantNoiseRms: number;
  /** Ideal SNR for a full-scale sine, 6.02·N + 1.76 dB. */
  idealSnrDb: number;
}

function lsbOf(vref: number, bits: number, convention: AdcConvention) {
  assertPositive('Vref', vref);
  assertPositiveInt('Bits', bits);
  if (bits > 32) throw new Error('Bits must be ≤ 32');
  const levels = 2 ** bits;
  const divisor = convention === '2^N' ? levels : levels - 1;
  return { levels, divisor, lsb: vref / divisor, maxCode: levels - 1 };
}

export function adcQuantize({ vin, vref, bits, convention = '2^N', rounding = 'floor' }: AdcInput): AdcResult {
  assertFinite('Vin', vin);
  const { levels, divisor, lsb, maxCode } = lsbOf(vref, bits, convention);
  const idealCode = vin / lsb;
  const q = rounding === 'floor' ? Math.floor(idealCode + 1e-9) : Math.round(idealCode);
  const code = Math.min(maxCode, Math.max(0, q));
  const clipped = q < 0 ? 'low' : q > maxCode ? 'high' : 'none';
  const reconstructed = code * lsb;
  const quantError = vin - reconstructed;
  return {
    levels,
    maxCode,
    divisor,
    lsb,
    idealCode,
    code,
    clipped,
    reconstructed,
    quantError,
    quantErrorLsb: quantError / lsb,
    quantNoiseRms: lsb / Math.sqrt(12),
    idealSnrDb: 6.02 * bits + 1.76,
  };
}

export interface CodeRange {
  lsb: number;
  /** Lowest input voltage that produces this code. */
  vLow: number;
  /** Upper bound (exclusive) of the input range producing this code. */
  vHigh: number;
  /** Centre of the range. */
  vMid: number;
  /** Code 0 also absorbs every input below vLow (under-range clipping). */
  openBelow: boolean;
  /** The top code also absorbs every input above vHigh (over-range clipping). */
  openAbove: boolean;
}

/** Reverse: which nominal input-voltage interval [vLow, vHigh) maps to `code`? */
export function adcCodeToVoltage(code: number, vref: number, bits: number, convention: AdcConvention = '2^N', rounding: AdcRounding = 'floor'): CodeRange {
  const { lsb, maxCode } = lsbOf(vref, bits, convention);
  if (!Number.isInteger(code) || code < 0 || code > maxCode) throw new Error(`Code must be an integer between 0 and ${maxCode}`);
  const vLow = rounding === 'floor' ? code * lsb : (code - 0.5) * lsb;
  const vHigh = vLow + lsb;
  return {
    lsb,
    vLow,
    vHigh,
    vMid: (vLow + vHigh) / 2,
    openBelow: code === 0,
    openAbove: code === maxCode,
  };
}
