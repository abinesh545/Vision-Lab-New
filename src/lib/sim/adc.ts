/**
 * Ideal unipolar ADC: input range [0, Vref), N bits.
 *
 * Two common LSB conventions exist in datasheets and textbooks:
 *  - 'pow2'   LSB = Vref / 2^N        (code 2^N would correspond to Vref; most real ADCs)
 *  - 'pow2m1' LSB = Vref / (2^N − 1)  (full-scale code maps exactly to Vref)
 * Rounding: 'floor' (truncating, mid-tread offset of ½ LSB) or 'round' (nearest).
 */

export type LsbConvention = 'pow2' | 'pow2m1';
export type Rounding = 'floor' | 'round';

export interface AdcConfig {
  vref: number;
  bits: number;
  convention: LsbConvention;
  rounding: Rounding;
}

export interface AdcResult {
  code: number;
  /** 'low' when Vin < 0, 'high' when the ideal code exceeds the maximum code. */
  clipped: 'low' | 'high' | null;
  lsb: number;
  maxCode: number;
  /** Voltage represented by the code (code · LSB). */
  vq: number;
  /** Quantisation error Vin − vq (V). Large when clipped. */
  error: number;
}

export function lsbSize(c: Pick<AdcConfig, 'vref' | 'bits' | 'convention'>): number {
  const n = 2 ** c.bits;
  return c.vref / (c.convention === 'pow2' ? n : n - 1);
}

export function quantize(vin: number, c: AdcConfig): AdcResult {
  if (!(c.vref > 0)) throw new Error('Vref must be positive');
  if (!Number.isInteger(c.bits) || c.bits < 1 || c.bits > 32) throw new Error('bits must be an integer 1…32');
  const lsb = lsbSize(c);
  const maxCode = 2 ** c.bits - 1;
  const x = vin / lsb;
  // Tiny epsilon so values like 1 V / (2 V/4096) = 2048 do not floor to 2047 through FP noise.
  const ideal = c.rounding === 'floor' ? Math.floor(x + 1e-9) : Math.round(x);
  let code = ideal;
  let clipped: AdcResult['clipped'] = null;
  if (ideal < 0) {
    code = 0;
    clipped = 'low';
  } else if (ideal > maxCode) {
    code = maxCode;
    clipped = 'high';
  }
  const vq = code * lsb;
  return { code, clipped, lsb, maxCode, vq, error: vin - vq };
}

export const toHex = (code: number, bits: number) => '0x' + code.toString(16).toUpperCase().padStart(Math.ceil(bits / 4), '0');
export const toBin = (code: number, bits: number) => code.toString(2).padStart(bits, '0');

/**
 * Bytes of one pixel in an unpacked little-endian container (GenICam Mono10/Mono12/Mono16:
 * 16-bit word, LSB-aligned, low byte first). For ≤ 8 bits a single byte is used.
 */
export function unpackedLeBytes(code: number, bits: number): number[] {
  if (bits <= 8) return [code & 0xff];
  const bytes: number[] = [];
  const n = Math.ceil(bits / 8) <= 2 ? 2 : 4;
  for (let i = 0; i < n; i++) bytes.push((code >>> (8 * i)) & 0xff);
  return bytes;
}

export const hexBytes = (b: number[]) => b.map((x) => x.toString(16).toUpperCase().padStart(2, '0')).join(' ');

export type Waveform = 'dc' | 'sine' | 'ramp';

export interface WaveformParams {
  kind: Waveform;
  /** DC level, or the offset of the sine. */
  level: number;
  /** Sine amplitude (V). */
  amplitude: number;
  /** Ramp start/end (V). */
  rampFrom: number;
  rampTo: number;
  /** Cycles displayed for the sine. */
  cycles: number;
}

/** Analogue input at normalised time t ∈ [0, 1]. */
export function waveformAt(p: WaveformParams, t: number): number {
  switch (p.kind) {
    case 'dc':
      return p.level;
    case 'sine':
      return p.level + p.amplitude * Math.sin(2 * Math.PI * p.cycles * t);
    case 'ramp':
      return p.rampFrom + (p.rampTo - p.rampFrom) * t;
  }
}

/** Sample the waveform at n equally spaced instants and quantise each sample. */
export function sampleAndQuantize(p: WaveformParams, c: AdcConfig, n: number) {
  const out: { t: number; vin: number; r: AdcResult }[] = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1);
    const vin = waveformAt(p, t);
    out.push({ t, vin, r: quantize(vin, c) });
  }
  return out;
}

/** Theoretical SNR of an ideal N-bit ADC for a full-scale sine: 6.02·N + 1.76 dB. */
export const idealSineSnrDb = (bits: number) => 6.02 * bits + 1.76;
