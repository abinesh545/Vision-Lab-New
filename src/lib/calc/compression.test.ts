import { describe, expect, it } from 'vitest';
import {
  bitsPerPixel,
  compressedFromRatio,
  compressedFromReduction,
  compressionRatio,
  jpegSizeEstimate,
  kbPerMp,
  originalFromReduction,
  ratioFromReduction,
  uncompressedFromRatio,
} from './compression';

describe('compression ratio', () => {
  it('case study 1000×444 RGB24 vs 64.1 KB', () => {
    const r = compressionRatio(1_332_000, 64_100);
    expect(r.ratio).toBeCloseTo(20.7800312, 6);
    expect(r.reductionPercent).toBeCloseTo(95.18768769, 6);
    expect(bitsPerPixel(64_100, 444_000)).toBeCloseTo(1.154955, 5);
  });
  it('reverse round trips', () => {
    expect(compressedFromRatio(1000, 20)).toBe(50);
    expect(uncompressedFromRatio(50, 20)).toBe(1000);
    expect(compressionRatio(1000, compressedFromRatio(1000, 7.3)).ratio).toBeCloseTo(7.3, 12);
  });
  it('rejects invalid', () => {
    expect(() => compressionRatio(0, 1)).toThrow();
    expect(() => compressionRatio(1, -1)).toThrow();
    expect(() => compressedFromRatio(1, 0)).toThrow();
    expect(() => bitsPerPixel(1, NaN)).toThrow();
  });
});

describe('compression percentage', () => {
  it('95 % ↔ 20:1, 99 % ↔ 100:1', () => {
    expect(ratioFromReduction(95)).toBeCloseTo(20, 12);
    expect(ratioFromReduction(99)).toBeCloseTo(100, 9);
    expect(ratioFromReduction(0)).toBe(1);
  });
  it('round trip sizes', () => {
    expect(compressedFromReduction(3456, 90)).toBeCloseTo(345.6, 9);
    expect(originalFromReduction(345.6, 90)).toBeCloseTo(3456, 9);
    expect(compressedFromReduction(100, -10)).toBeCloseTo(110, 12);
  });
  it('rejects ≥ 100 %', () => {
    expect(() => ratioFromReduction(100)).toThrow();
    expect(() => originalFromReduction(10, 150)).toThrow();
    expect(() => ratioFromReduction(NaN)).toThrow();
  });
});

describe('KB/MP and JPEG estimate', () => {
  it('case study 64.1 KB @ 1000×444 → 144.37 KB/MP', () => {
    const r = kbPerMp(64.1, 1000, 444);
    expect(r.kbPerMp).toBeCloseTo(144.369369, 5);
    expect(r.bitsPerPixel).toBeCloseTo(1.154955, 5);
  });
  it('20 MP target → ≈ 2887 KB', () => {
    const rho = kbPerMp(64.1, 1000, 444).kbPerMp;
    const e = jpegSizeEstimate(rho, 20);
    expect(e.estimateKB).toBeCloseTo(2887.387, 2);
    expect(e.lowKB).toBeCloseTo(e.estimateKB / 1.5, 9);
    expect(e.highKB).toBeCloseTo(e.estimateKB * 1.5, 9);
  });
  it('125 KB/MP ≡ 1 bit/px', () => {
    expect(jpegSizeEstimate(125, 1).bitsPerPixel).toBe(1);
  });
  it('rejects invalid', () => {
    expect(() => jpegSizeEstimate(100, 0)).toThrow();
    expect(() => jpegSizeEstimate(100, 1, 0.5)).toThrow();
    expect(() => kbPerMp(0, 10, 10)).toThrow();
    expect(() => kbPerMp(1, Infinity, 10)).toThrow();
  });
});
