import { describe, expect, it } from 'vitest';
import { adcCodeToVoltage, adcQuantize } from './adc';

describe('adcQuantize', () => {
  it('case study: 1 V / 2 V / 12-bit → 2048', () => {
    const r = adcQuantize({ vin: 1, vref: 2, bits: 12 });
    expect(r.code).toBe(2048);
    expect(r.lsb).toBeCloseTo(2 / 4096, 15);
    expect(r.lsb * 1e3).toBeCloseTo(0.48828125, 12);
    expect(r.quantError).toBeCloseTo(0, 12);
    expect(r.clipped).toBe('none');
    expect(r.quantNoiseRms).toBeCloseTo(0.48828125e-3 / Math.sqrt(12), 15);
    expect(r.idealSnrDb).toBeCloseTo(74, 2);
  });
  it('2^N − 1 convention: floor 2047, round 2048', () => {
    expect(adcQuantize({ vin: 1, vref: 2, bits: 12, convention: '2^N-1' }).code).toBe(2047);
    expect(adcQuantize({ vin: 1, vref: 2, bits: 12, convention: '2^N-1', rounding: 'round' }).code).toBe(2048);
    expect(adcQuantize({ vin: 2, vref: 2, bits: 12, convention: '2^N-1' }).code).toBe(4095);
  });
  it('floor error is within [0, 1) LSB, round within ±½ LSB', () => {
    for (const vin of [0.1234, 0.5, 0.77777, 1.9999]) {
      const f = adcQuantize({ vin, vref: 2, bits: 10 });
      expect(f.quantErrorLsb).toBeGreaterThanOrEqual(-1e-6);
      expect(f.quantErrorLsb).toBeLessThan(1);
      const r = adcQuantize({ vin, vref: 2, bits: 10, rounding: 'round' });
      if (r.clipped === 'none') expect(Math.abs(r.quantErrorLsb)).toBeLessThanOrEqual(0.5 + 1e-9);
      else expect(r.code).toBe(1023);
    }
  });
  it('clips over- and under-range', () => {
    expect(adcQuantize({ vin: 2.5, vref: 2, bits: 12 })).toMatchObject({ code: 4095, clipped: 'high' });
    expect(adcQuantize({ vin: 2, vref: 2, bits: 12 })).toMatchObject({ code: 4095, clipped: 'high' });
    expect(adcQuantize({ vin: -0.1, vref: 2, bits: 12 })).toMatchObject({ code: 0, clipped: 'low' });
    expect(adcQuantize({ vin: 1e12, vref: 1, bits: 8 }).code).toBe(255);
  });
  it('8-bit 1.65 / 3.3 V → 128', () => {
    expect(adcQuantize({ vin: 1.65, vref: 3.3, bits: 8 }).code).toBe(128);
  });
  it('rejects invalid', () => {
    expect(() => adcQuantize({ vin: NaN, vref: 2, bits: 12 })).toThrow();
    expect(() => adcQuantize({ vin: 1, vref: 0, bits: 12 })).toThrow();
    expect(() => adcQuantize({ vin: 1, vref: 2, bits: 0 })).toThrow();
    expect(() => adcQuantize({ vin: 1, vref: 2, bits: 12.5 })).toThrow();
    expect(() => adcQuantize({ vin: 1, vref: Infinity, bits: 12 })).toThrow();
  });
});

describe('adcCodeToVoltage (reverse)', () => {
  it('code 2048 / 12-bit / 2 V floor', () => {
    const r = adcCodeToVoltage(2048, 2, 12);
    expect(r.vLow).toBeCloseTo(1, 12);
    expect(r.vHigh).toBeCloseTo(1 + 2 / 4096, 12);
    expect(r.openAbove).toBe(false);
  });
  it('round convention centres on code × LSB', () => {
    const r = adcCodeToVoltage(100, 1, 10, '2^N', 'round');
    expect(r.vMid).toBeCloseTo(100 / 1024, 12);
  });
  it('round trip: every voltage in the interval maps back to the code', () => {
    for (const code of [0, 1, 777, 1023]) {
      for (const rounding of ['floor', 'round'] as const) {
        const r = adcCodeToVoltage(code, 1, 10, '2^N', rounding);
        expect(adcQuantize({ vin: r.vMid, vref: 1, bits: 10, rounding }).code).toBe(code);
      }
    }
    expect(adcCodeToVoltage(1023, 1, 10).openAbove).toBe(true);
    expect(adcCodeToVoltage(0, 1, 10).openBelow).toBe(true);
  });
  it('rejects out-of-range codes', () => {
    expect(() => adcCodeToVoltage(4096, 2, 12)).toThrow();
    expect(() => adcCodeToVoltage(-1, 2, 12)).toThrow();
    expect(() => adcCodeToVoltage(1.5, 2, 12)).toThrow();
  });
});
