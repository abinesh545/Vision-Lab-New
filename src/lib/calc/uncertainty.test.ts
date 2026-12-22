import { describe, expect, it } from 'vitest';
import { combine, quantisation, rectangular, thermalExpansionUm, triangular, tur, uShaped, visionBudget } from './uncertainty';

describe('type B conversions', () => {
  it('standard divisors', () => {
    expect(rectangular(Math.sqrt(3))).toBeCloseTo(1, 12);
    expect(uShaped(Math.SQRT2)).toBeCloseTo(1, 12);
    expect(triangular(Math.sqrt(6))).toBeCloseTo(1, 12);
    expect(quantisation(15)).toBeCloseTo(4.330127, 6);
    expect(() => rectangular(-1)).toThrow();
    expect(() => quantisation(NaN)).toThrow();
  });
  it('thermal: aluminium 23 ppm/K, 15 mm, 5 K → 1.725 µm', () => {
    expect(thermalExpansionUm(23, 15, 5)).toBeCloseTo(1.725, 12);
    expect(thermalExpansionUm(23, 15, -5)).toBeCloseTo(1.725, 12);
  });
});

describe('combine', () => {
  it('3-4-5 RSS', () => {
    const b = combine([{ name: 'a', u: 3 }, { name: 'b', u: 4 }], 2);
    expect(b.uc).toBe(5);
    expect(b.U).toBe(10);
    expect(b.dominant).toBe('b');
    expect(b.contributors[1].share).toBeCloseTo(0.64, 12);
  });
  it('all zero is valid', () => {
    const b = combine([{ name: 'a', u: 0 }], 2);
    expect(b.uc).toBe(0);
    expect(b.contributors[0].share).toBe(0);
  });
  it('rejects invalid', () => {
    expect(() => combine([{ name: 'a', u: -1 }], 2)).toThrow();
    expect(() => combine([{ name: 'a', u: 1 }], 0)).toThrow();
    expect(() => combine([{ name: 'a', u: Infinity }], 2)).toThrow();
  });
});

describe('TUR', () => {
  it('classifies', () => {
    expect(tur(50, 5)).toEqual({ ratio: 10, verdict: 'excellent' });
    expect(tur(50, 10).verdict).toBe('acceptable');
    expect(tur(50, 15).verdict).toBe('marginal');
    expect(tur(50, 25).verdict).toBe('insufficient');
    expect(tur(50, 0).ratio).toBe(Infinity);
  });
});

describe('vision budget — FOV 15 mm / 1000 px (15 µm/px)', () => {
  const base = {
    pixelUm: 15,
    edgeMethod: 'subpixel' as const,
    subpixelSigmaPx: 0.1,
    edges: 2,
    calibrationUm: 1,
    distortionUm: 2,
    alphaPpmPerK: 23,
    lengthMm: 15,
    deltaTK: 5,
    vibrationUm: 1,
    repeatabilityUm: 1.5,
    k: 2,
  };
  it('worked example', () => {
    const b = visionBudget(base);
    const expected = [1.5 * Math.SQRT2, 1, 2 / Math.sqrt(3), 1.725 / Math.sqrt(3), 1 / Math.SQRT2, 1.5];
    expected.forEach((u, i) => expect(b.contributors[i].u).toBeCloseTo(u, 12));
    const uc = Math.sqrt(expected.reduce((s, u) => s + u * u, 0));
    expect(b.uc).toBeCloseTo(uc, 12);
    expect(b.uc).toBeCloseTo(3.2520, 3);
    expect(b.U).toBeCloseTo(2 * uc, 12);
    expect(b.dominant).toBe('Sub-pixel edge');
  });
  it('whole-pixel quantisation dominates', () => {
    const b = visionBudget({ ...base, edgeMethod: 'pixel' });
    expect(b.contributors[0].name).toBe('Pixel quantisation');
    expect(b.contributors[0].u).toBeCloseTo((15 / Math.sqrt(12)) * Math.SQRT2, 12);
    expect(b.dominant).toBe('Pixel quantisation');
  });
});
