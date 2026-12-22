import { describe, expect, it } from 'vitest';
import { histogram, sensorModel, simulatePixels, type SensorParams } from './sensor';
import { mulberry32, poisson } from './common';

const base: SensorParams = {
  photonFlux: 10, // photons/µs
  exposureUs: 1000, // → 10 000 photons
  qe: 0.6,
  fullWell: 10000,
  convGainUv: 100, // 100 µV/e⁻
  analogGain: 1,
  readNoise: 3,
  darkCurrent: 0,
  bits: 12,
  vref: 1,
};

describe('sensorModel', () => {
  it('computes the photon → electron → voltage → DN chain', () => {
    const r = sensorModel(base);
    expect(r.photons).toBe(10000);
    expect(r.signalE).toBeCloseTo(6000, 9);
    expect(r.voltage).toBeCloseTo(0.6, 9);
    expect(r.dn).toBe(Math.floor(0.6 * 4096));
    expect(r.shotNoiseE).toBeCloseTo(Math.sqrt(6000), 9);
    expect(r.systemGain).toBeCloseTo(0.4096, 9);
    expect(r.wellSaturated).toBe(false);
  });
  it('total noise adds shot, read and quantisation noise in quadrature', () => {
    const r = sensorModel(base);
    const q = 1 / 0.4096 / Math.sqrt(12);
    expect(r.totalNoiseE).toBeCloseTo(Math.sqrt(6000 + 9 + q * q), 9);
    expect(r.snrDb).toBeCloseTo(20 * Math.log10(6000 / r.totalNoiseE), 9);
  });
  it('detects full-well saturation and ADC clipping', () => {
    const sat = sensorModel({ ...base, photonFlux: 100 });
    expect(sat.wellSaturated).toBe(true);
    expect(sat.clippedE).toBe(10000);
    expect(sat.snr).toBe(0);
    const adc = sensorModel({ ...base, analogGain: 4 });
    expect(adc.adcLimited).toBe(true);
    expect(adc.adcSaturated).toBe(true);
    expect(adc.dn).toBe(4095);
  });
  it('dark scene: zero photons gives only dark signal', () => {
    const r = sensorModel({ ...base, photonFlux: 0, darkCurrent: 1000, exposureUs: 1e6 });
    expect(r.signalE).toBe(0);
    expect(r.darkE).toBeCloseTo(1000, 9);
    expect(r.snr).toBe(0);
  });
  it('dynamic range = FW / read noise', () => {
    expect(sensorModel(base).dynamicRangeDb).toBeCloseTo(20 * Math.log10(10000 / 3), 9);
  });
});

describe('simulatePixels', () => {
  it('is deterministic for a seed', () => {
    const a = simulatePixels(base, 500, 42);
    const b = simulatePixels(base, 500, 42);
    expect(Array.from(a.codes)).toEqual(Array.from(b.codes));
  });
  it('sample mean and spread match the analytic model', () => {
    const p = { ...base, photonFlux: 1 }; // 600 e⁻
    const sim = simulatePixels(p, 4000, 7);
    const m = sensorModel(p);
    expect(sim.mean).toBeCloseTo(m.signalE * m.systemGain, -1); // ±5 DN
    expect(sim.std / (m.totalNoiseE * m.systemGain)).toBeGreaterThan(0.9);
    expect(sim.std / (m.totalNoiseE * m.systemGain)).toBeLessThan(1.1);
  });
  it('saturated pixels pile up at the full-well code', () => {
    const sim = simulatePixels({ ...base, photonFlux: 100, readNoise: 0 }, 200, 3);
    expect(sim.fullWellFraction).toBe(1);
    expect(sim.std).toBe(0);
  });
  it('poisson sampler variance ≈ mean (small and large λ)', () => {
    for (const lambda of [4, 200]) {
      const rng = mulberry32(9);
      const xs = Array.from({ length: 20000 }, () => poisson(rng, lambda));
      const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
      const v = xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length;
      expect(mean / lambda).toBeCloseTo(1, 1);
      expect(v / lambda).toBeCloseTo(1, 1);
    }
    expect(poisson(mulberry32(1), 0)).toBe(0);
  });
  it('histogram counts every in-range code once', () => {
    const h = histogram([0, 1, 2, 3, 3, 9], 0, 9, 5);
    expect(h.counts).toEqual([2, 3, 0, 0, 1]);
    expect(h.counts.reduce((a, b) => a + b, 0)).toBe(6);
  });
});
