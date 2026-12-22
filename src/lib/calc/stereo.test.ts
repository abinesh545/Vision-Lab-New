import { describe, expect, it } from 'vitest';
import {
  baselineForUncertainty,
  depthFromDisparity,
  depthUncertainty,
  disparityFromDepth,
  focalLengthPx,
  focalLengthPxFromHfov,
  maxDepthForUncertainty,
} from './stereo';

describe('stereo depth', () => {
  it('f = 4 mm, 3 µm pitch → 1333.33 px', () => {
    expect(focalLengthPx(4, 3)).toBeCloseTo(1333.333, 3);
  });
  it('f = 1000 px, B = 100 mm, d = 50 px → Z = 2000 mm', () => {
    expect(depthFromDisparity(1000, 100, 50)).toBe(2000);
    expect(disparityFromDepth(1000, 100, 2000)).toBe(50);
  });
  it('HFOV 90° on 1280 px → f = 640 px', () => {
    expect(focalLengthPxFromHfov(90, 1280)).toBeCloseTo(640, 9);
    expect(() => focalLengthPxFromHfov(180, 1280)).toThrow();
  });
  it('round trip depth ↔ disparity', () => {
    for (const z of [70, 500, 12345.6]) expect(depthFromDisparity(674, 18, disparityFromDepth(674, 18, z))).toBeCloseTo(z, 9);
  });
});

describe('depth uncertainty', () => {
  it('Z = 2000 mm, Δd = 0.25 px, f = 1000 px, B = 100 mm → ΔZ = 10 mm', () => {
    expect(depthUncertainty(1000, 100, 2000, 0.25)).toBe(10);
  });
  it('quadratic in Z', () => {
    expect(depthUncertainty(1000, 100, 4000, 0.25) / depthUncertainty(1000, 100, 2000, 0.25)).toBeCloseTo(4, 12);
  });
  it('D405-like: f ≈ 674 px, B = 18 mm, Z = 200 mm, Δd = 0.08 px → ≈ 0.264 mm', () => {
    expect(depthUncertainty(674, 18, 200, 0.08)).toBeCloseTo(3200 / (674 * 18), 12);
  });
  it('reverse: max depth and baseline round trip', () => {
    const dz = depthUncertainty(1000, 100, 2000, 0.25);
    expect(maxDepthForUncertainty(1000, 100, dz, 0.25)).toBeCloseTo(2000, 9);
    expect(baselineForUncertainty(1000, 2000, dz, 0.25)).toBeCloseTo(100, 9);
  });
  it('rejects zero / negative / NaN / Infinity', () => {
    for (const bad of [0, -1, NaN, Infinity]) {
      expect(() => depthFromDisparity(1000, 100, bad)).toThrow();
      expect(() => depthUncertainty(1000, bad, 2000, 0.25)).toThrow();
      expect(() => focalLengthPx(bad, 3)).toThrow();
    }
  });
  it('very large values', () => {
    expect(depthUncertainty(1e9, 1e9, 1e9, 1)).toBe(1);
  });
});
