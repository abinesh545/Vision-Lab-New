import { describe, expect, it } from 'vitest';
import { hexBytes, idealSineSnrDb, lsbSize, quantize, sampleAndQuantize, toBin, toHex, unpackedLeBytes, type AdcConfig } from './adc';

const c12: AdcConfig = { vref: 2, bits: 12, convention: 'pow2', rounding: 'floor' };

describe('quantize', () => {
  it('required preset: Vin 1 V, Vref 2 V, 12-bit → 2048 = 0x800, Mono12 LE bytes 00 08', () => {
    const r = quantize(1, c12);
    expect(r.code).toBe(2048);
    expect(toHex(r.code, 12)).toBe('0x800');
    expect(toBin(r.code, 12)).toBe('100000000000');
    expect(hexBytes(unpackedLeBytes(r.code, 12))).toBe('00 08');
    expect(r.lsb).toBeCloseTo(2 / 4096, 15);
    expect(r.clipped).toBeNull();
  });
  it('2^N − 1 convention changes the code for the same input', () => {
    expect(quantize(1, { ...c12, convention: 'pow2m1' }).code).toBe(2047);
    expect(quantize(1, { ...c12, convention: 'pow2m1', rounding: 'round' }).code).toBe(2048);
    expect(lsbSize({ vref: 2, bits: 12, convention: 'pow2m1' })).toBeCloseTo(2 / 4095, 15);
  });
  it('clips at and above Vref and below 0', () => {
    const hi = quantize(2, c12);
    expect(hi.code).toBe(4095);
    expect(hi.clipped).toBe('high');
    expect(quantize(5, c12).code).toBe(4095);
    const lo = quantize(-0.1, c12);
    expect(lo.code).toBe(0);
    expect(lo.clipped).toBe('low');
    // pow2m1 + floor: exactly Vref is the top code without clipping
    expect(quantize(2, { ...c12, convention: 'pow2m1' }).clipped).toBeNull();
  });
  it('floor error is in [0, 1 LSB), round error in [−½, ½] LSB', () => {
    for (let v = 0; v < 1.99; v += 0.0137) {
      const f = quantize(v, c12);
      expect(f.error).toBeGreaterThanOrEqual(-1e-9);
      expect(f.error).toBeLessThan(f.lsb + 1e-12);
      const r = quantize(v, { ...c12, rounding: 'round' });
      expect(Math.abs(r.error)).toBeLessThanOrEqual(r.lsb / 2 + 1e-12);
    }
  });
  it('1-bit and 16-bit extremes', () => {
    const one = { vref: 1, bits: 1, convention: 'pow2' as const, rounding: 'floor' as const };
    expect(quantize(0.49, one).code).toBe(0);
    expect(quantize(0.5, one).code).toBe(1);
    expect(quantize(0.99, one).code).toBe(1);
    expect(quantize(1, { vref: 2, bits: 16, convention: 'pow2', rounding: 'floor' }).code).toBe(32768);
    expect(hexBytes(unpackedLeBytes(0xabc, 12))).toBe('BC 0A');
    expect(unpackedLeBytes(200, 8)).toEqual([200]);
  });
  it('rejects invalid configs', () => {
    expect(() => quantize(1, { ...c12, vref: 0 })).toThrow();
    expect(() => quantize(1, { ...c12, bits: 0 })).toThrow();
  });
});

describe('waveforms', () => {
  it('samples a ramp monotonically and a DC level constantly', () => {
    const ramp = sampleAndQuantize({ kind: 'ramp', level: 0, amplitude: 0, rampFrom: 0, rampTo: 2, cycles: 1 }, { ...c12, bits: 3 }, 50);
    for (let i = 1; i < ramp.length; i++) expect(ramp[i].r.code).toBeGreaterThanOrEqual(ramp[i - 1].r.code);
    expect(ramp[0].r.code).toBe(0);
    expect(ramp.at(-1)!.r.code).toBe(7);
    const dc = sampleAndQuantize({ kind: 'dc', level: 1, amplitude: 0, rampFrom: 0, rampTo: 0, cycles: 1 }, c12, 5);
    expect(dc.every((s) => s.r.code === 2048)).toBe(true);
  });
  it('ideal SNR rule of thumb', () => {
    expect(idealSineSnrDb(12)).toBeCloseTo(74, 0);
  });
});
