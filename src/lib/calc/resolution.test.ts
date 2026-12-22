import { describe, expect, it } from 'vitest';
import { bytesToMp, mpToBytes, mpToResolution, otherDimension, packingComparison, resolutionToMp, sampleCount } from './resolution';
import { bitsPerPixelFor, fromBytes, parseAspect, toBytes } from './common';
import { tex } from './validate';

describe('resolutionToMp / mpToResolution', () => {
  it('worked examples', () => {
    expect(resolutionToMp(1000, 1000).megapixels).toBe(1);
    expect(resolutionToMp(1600, 720).pixels).toBe(1_152_000);
    expect(resolutionToMp(1000, 444).megapixels).toBeCloseTo(0.444, 12);
    expect(resolutionToMp(2448, 2048).megapixels).toBeCloseTo(5.013504, 9);
  });
  it('reverse round-trips', () => {
    const r = mpToResolution(1.152, 20, 9);
    expect(r.widthExact).toBeCloseTo(1600, 9);
    expect(r.heightExact).toBeCloseTo(720, 9);
    expect(r.width).toBe(1600);
    const s = mpToResolution(1, 1, 1);
    expect(s.width).toBe(1000);
    expect(s.actualMegapixels).toBe(1);
    const m = mpToResolution(20, 3, 2, 8);
    expect(m.width % 8).toBe(0);
    expect(Math.abs(m.actualMegapixels - 20)).toBeLessThan(0.05);
  });
  it('handles extremely large values', () => {
    expect(resolutionToMp(1e9, 1e9).megapixels).toBe(1e12);
  });
  it('rejects invalid', () => {
    for (const bad of [0, -1, NaN, Infinity]) {
      expect(() => resolutionToMp(bad, 10)).toThrow();
      expect(() => mpToResolution(bad, 4, 3)).toThrow();
    }
    expect(() => mpToResolution(1, 4, 3, 1.5)).toThrow();
  });
});

describe('mpToBytes / bytesToMp', () => {
  it('unit consistency MB vs MiB vs Mbit', () => {
    const s = mpToBytes(1, 24);
    expect(s.bytes).toBe(3e6);
    expect(s.MB).toBe(3);
    expect(s.MiB).toBeCloseTo(2.86102, 5);
    expect(s.Mbit).toBe(24);
    expect(mpToBytes(1, 10).bytes).toBe(1.25e6);
    expect(mpToBytes(5, 12).MB).toBeCloseTo(7.5, 12);
  });
  it('round trip', () => {
    expect(bytesToMp(mpToBytes(20, 24).bytes, 24)).toBeCloseTo(20, 12);
    expect(bytesToMp(3.456e6, 24)).toBeCloseTo(1.152, 12);
  });
  it('rejects invalid', () => {
    expect(() => mpToBytes(0, 8)).toThrow();
    expect(() => bytesToMp(100, 0)).toThrow();
    expect(() => bytesToMp(NaN, 8)).toThrow();
  });
});

describe('sampleCount / otherDimension', () => {
  it('counts', () => {
    expect(sampleCount(1000, 1000, 3).samples).toBe(3e6);
    expect(sampleCount(1600, 720, 4).samples).toBe(4_608_000);
    expect(sampleCount(1600, 720, 1.5).samples).toBe(1_728_000);
  });
  it('reverse round-trip', () => {
    expect(otherDimension(3e6, 1000, 3)).toBe(1000);
    expect(otherDimension(1_728_000, 1600, 1.5)).toBe(720);
    expect(() => otherDimension(0, 10)).toThrow();
  });
});

describe('packingComparison', () => {
  it('1000×1000 10-bit and 12-bit', () => {
    const a = packingComparison(1000, 1000, 10);
    expect(a.packedBytes).toBe(1.25e6);
    expect(a.containerBytes).toBe(2e6);
    expect(a.savingPercent).toBeCloseTo(37.5, 12);
    expect(a.mipiGroup).toBe(4);
    const b = packingComparison(1000, 1000, 12);
    expect(b.packedBytes).toBe(1.5e6);
    expect(b.savingPercent).toBeCloseTo(25, 12);
    expect(b.mipiGroup).toBe(2);
  });
  it('8 and 16 bit give no saving; odd sizes round up', () => {
    expect(packingComparison(100, 100, 8).savingPercent).toBe(0);
    expect(packingComparison(100, 100, 16).savingPercent).toBe(0);
    expect(packingComparison(3, 1, 10).packedBytes).toBe(4);
    expect(packingComparison(10, 10, 20).containerBits).toBe(32);
  });
  it('rejects invalid', () => {
    expect(() => packingComparison(10, 10, 0)).toThrow();
    expect(() => packingComparison(10, 10, 33)).toThrow();
    expect(() => packingComparison(10.5, 10, 10)).toThrow();
  });
});

describe('common helpers', () => {
  it('size units are decimal vs binary', () => {
    expect(toBytes(1, 'MB')).toBe(1e6);
    expect(toBytes(1, 'MiB')).toBe(1_048_576);
    expect(fromBytes(1e12, 'TiB')).toBeCloseTo(0.909495, 6);
    expect(() => toBytes(1, 'XB')).toThrow();
  });
  it('bits per pixel lookup', () => {
    expect(bitsPerPixelFor('Mono12p')).toBe(12);
    expect(bitsPerPixelFor('RGB8')).toBe(24);
    expect(bitsPerPixelFor('custom', 5)).toBe(5);
    expect(() => bitsPerPixelFor('custom', 0)).toThrow();
  });
  it('aspect parsing and tex formatting', () => {
    expect(parseAspect('16:9')).toEqual({ a: 16, b: 9 });
    expect(() => parseAspect('abc')).toThrow();
    expect(tex(1152000)).toBe('1\\,152\\,000');
    expect(tex(1e18)).toBe('1 \\times 10^{18}');
    expect(tex(Infinity)).toBe('\\infty');
  });
});
