/**
 * Linear camera-pixel model in the spirit of EMVA 1288:
 *   photons μp → electrons μe = η·μp (+ dark electrons μd = I_dark·t)
 *   → voltage  V = K_conv · G · N_e
 *   → digital  DN = ⌊V / Vref · 2^bits⌋ (clamped)
 * Noise: photon shot noise (Poisson, variance = mean), dark-current shot noise,
 * Gaussian read noise σ_r, and uniform quantisation noise (1 DN / √12).
 */
import { gaussian, mulberry32, poisson } from './common';

export interface SensorParams {
  /** Mean photons reaching the pixel per µs. */
  photonFlux: number;
  /** Exposure time (µs). */
  exposureUs: number;
  /** Quantum efficiency η (0…1). */
  qe: number;
  /** Full-well capacity (e⁻). */
  fullWell: number;
  /** Conversion gain at the sense node (µV/e⁻). */
  convGainUv: number;
  /** Analogue (PGA) gain, linear. */
  analogGain: number;
  /** Read (temporal dark) noise σ_r (e⁻ rms). */
  readNoise: number;
  /** Dark current (e⁻/s). */
  darkCurrent: number;
  bits: number;
  /** ADC input range (V). */
  vref: number;
}

export interface SensorResult {
  photons: number;
  signalE: number;
  darkE: number;
  /** Mean collected electrons (signal + dark), before full-well clipping. */
  totalE: number;
  /** Mean electrons after full-well clipping. */
  clippedE: number;
  shotNoiseE: number;
  darkNoiseE: number;
  /** Quantisation noise referred to electrons. */
  quantNoiseE: number;
  totalNoiseE: number;
  snr: number;
  snrDb: number;
  /** Mean voltage at the ADC input (V). */
  voltage: number;
  /** Mean digital number. */
  dn: number;
  maxDn: number;
  /** System gain K (DN per electron). */
  systemGain: number;
  /** Full well is reached by the mean signal. */
  wellSaturated: boolean;
  /** The ADC clips before full well: K_conv·G·FW > Vref. */
  adcLimited: boolean;
  /** Mean signal clips in the ADC. */
  adcSaturated: boolean;
  /** Dynamic range FW / σ_r (dB). */
  dynamicRangeDb: number;
  /** Electrons per DN (inverse system gain). */
  ePerDn: number;
}

export function sensorModel(p: SensorParams): SensorResult {
  const photons = Math.max(0, p.photonFlux * p.exposureUs);
  const signalE = p.qe * photons;
  const darkE = Math.max(0, p.darkCurrent * p.exposureUs * 1e-6);
  const totalE = signalE + darkE;
  const clippedE = Math.min(totalE, p.fullWell);
  const maxDn = 2 ** p.bits - 1;
  const voltsPerE = p.convGainUv * 1e-6 * p.analogGain;
  const systemGain = (voltsPerE / p.vref) * 2 ** p.bits; // DN/e⁻
  const ePerDn = systemGain > 0 ? 1 / systemGain : Infinity;
  const voltage = clippedE * voltsPerE;
  const dnIdeal = Math.floor((voltage / p.vref) * 2 ** p.bits);
  const dn = Math.min(maxDn, Math.max(0, dnIdeal));
  const shotNoiseE = Math.sqrt(signalE);
  const darkNoiseE = Math.sqrt(darkE);
  const quantNoiseE = ePerDn / Math.sqrt(12);
  const totalNoiseE = Math.sqrt(signalE + darkE + p.readNoise ** 2 + quantNoiseE ** 2);
  const wellSaturated = totalE >= p.fullWell;
  const snr = wellSaturated ? 0 : totalNoiseE > 0 ? signalE / totalNoiseE : Infinity;
  return {
    photons,
    signalE,
    darkE,
    totalE,
    clippedE,
    shotNoiseE,
    darkNoiseE,
    quantNoiseE,
    totalNoiseE,
    snr,
    snrDb: snr > 0 ? 20 * Math.log10(snr) : -Infinity,
    voltage,
    dn,
    maxDn,
    systemGain,
    wellSaturated,
    adcLimited: p.fullWell * voltsPerE > p.vref,
    adcSaturated: dnIdeal > maxDn,
    dynamicRangeDb: p.readNoise > 0 ? 20 * Math.log10(p.fullWell / p.readNoise) : Infinity,
    ePerDn,
  };
}

export interface PixelSimulation {
  codes: Uint32Array;
  mean: number;
  std: number;
  /** Fraction of pixels at the maximum code (clipped). */
  clippedFraction: number;
  /** Fraction of pixels at full well. */
  fullWellFraction: number;
}

/** Monte-Carlo simulation of `n` identical pixels (deterministic for a given seed). */
export function simulatePixels(p: SensorParams, n: number, seed = 1): PixelSimulation {
  const rng = mulberry32(seed);
  const photons = Math.max(0, p.photonFlux * p.exposureUs);
  const darkMean = Math.max(0, p.darkCurrent * p.exposureUs * 1e-6);
  const maxDn = 2 ** p.bits - 1;
  const dnPerE = ((p.convGainUv * 1e-6 * p.analogGain) / p.vref) * 2 ** p.bits;
  const codes = new Uint32Array(n);
  let sum = 0;
  let sum2 = 0;
  let clipped = 0;
  let full = 0;
  for (let i = 0; i < n; i++) {
    // Thinned Poisson: detecting photons with probability η is again Poisson(η·μp).
    let e = poisson(rng, p.qe * photons) + poisson(rng, darkMean);
    if (e >= p.fullWell) {
      e = p.fullWell;
      full++;
    }
    const eRead = e + p.readNoise * gaussian(rng);
    let code = Math.floor(eRead * dnPerE);
    if (code < 0) code = 0;
    if (code >= maxDn) {
      code = maxDn;
      clipped++;
    }
    codes[i] = code;
    sum += code;
    sum2 += code * code;
  }
  const mean = n ? sum / n : 0;
  const std = n > 1 ? Math.sqrt(Math.max(0, (sum2 - n * mean * mean) / (n - 1))) : 0;
  return { codes, mean, std, clippedFraction: n ? clipped / n : 0, fullWellFraction: n ? full / n : 0 };
}

/** Histogram of integer codes in `bins` equal bins over [lo, hi]. */
export function histogram(codes: ArrayLike<number>, lo: number, hi: number, bins: number) {
  const counts = new Array<number>(bins).fill(0);
  const w = Math.max(1e-12, (hi - lo + 1) / bins);
  for (let i = 0; i < codes.length; i++) {
    const b = Math.floor((codes[i] - lo) / w);
    if (b >= 0 && b < bins) counts[b]++;
  }
  return { counts, binWidth: w };
}
