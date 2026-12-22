import { describe, expect, it } from 'vitest';
import {
  fovFromScale,
  maxExposureForBlur,
  maxSpeedForBlur,
  motionBlur,
  pixelScale,
  pixelsForScale,
  samplingCapability,
  spatialSampling,
  speedFromMmPerS,
  speedToMmPerS,
} from './measurement';

describe('speed units', () => {
  it('converts mm/s, m/s, m/min', () => {
    expect(speedToMmPerS(2500, 'mm/s')).toBe(2500);
    expect(speedToMmPerS(2.5, 'm/s')).toBe(2500);
    expect(speedToMmPerS(150, 'm/min')).toBeCloseTo(2500, 10);
    expect(speedFromMmPerS(2500, 'm/min')).toBeCloseTo(150, 10);
    expect(() => speedToMmPerS(1, 'km/h')).toThrow();
  });
});

describe('pixel scale', () => {
  it('FOV 15 mm on 1000 px → 15 µm/px', () => {
    const r = pixelScale(15, 1000);
    expect(r.mmPerPx).toBe(0.015);
    expect(r.umPerPx).toBe(15);
    expect(r.pxPerMm).toBeCloseTo(66.6667, 4);
  });
  it('reverse modes round-trip', () => {
    expect(fovFromScale(0.015, 1000)).toBe(15);
    expect(pixelsForScale(15, 0.015)).toEqual({ exact: 15 / 0.015, required: 1000 });
    expect(pixelsForScale(15, 0.014).required).toBe(1072);
  });
  it('rejects invalid', () => {
    for (const bad of [0, -3, NaN, Infinity]) {
      expect(() => pixelScale(bad, 1000)).toThrow();
      expect(() => pixelScale(15, bad)).toThrow();
      expect(() => pixelsForScale(15, bad)).toThrow();
    }
  });
  it('huge values', () => {
    expect(pixelScale(1e9, 1e9).mmPerPx).toBe(1);
  });
});

describe('spatial sampling', () => {
  it('FOV 15 mm, 0.1 mm feature @ 3 px, ±0.05 mm tolerance band 0.1 mm, 10:1, 0.1 px', () => {
    const r = spatialSampling({ fovMm: 15, featureMm: 0.1, pxPerFeature: 3, toleranceMm: 0.1, ratio: 10, subpixelPx: 0.1 });
    expect(r.detectionMmPerPx).toBeCloseTo(0.033333, 6);
    expect(r.detectionPixels).toBe(450);
    expect(r.measurementResolutionMm).toBeCloseTo(0.01, 12);
    expect(r.measurementMmPerPx).toBeCloseTo(0.1, 12);
    expect(r.measurementPixels).toBe(150);
    expect(r.requiredPixels).toBe(450);
    expect(r.governedBy).toBe('detection');
  });
  it('whole-pixel measurement is governed by tolerance', () => {
    const r = spatialSampling({ fovMm: 15, featureMm: 0.1, pxPerFeature: 3, toleranceMm: 0.1, ratio: 10, subpixelPx: 1 });
    expect(r.measurementPixels).toBe(1500);
    expect(r.governedBy).toBe('measurement');
  });
  it('capability is the inverse', () => {
    const c = samplingCapability(15, 450, 3, 10, 0.1);
    expect(c.minFeatureMm).toBeCloseTo(0.1, 12);
    expect(c.minToleranceMm).toBeCloseTo(0.033333, 6);
  });
  it('rejects invalid', () => {
    expect(() => spatialSampling({ fovMm: 15, featureMm: 0, pxPerFeature: 3, toleranceMm: 0.1, ratio: 10, subpixelPx: 1 })).toThrow();
    expect(() => spatialSampling({ fovMm: 15, featureMm: 1, pxPerFeature: NaN, toleranceMm: 0.1, ratio: 10, subpixelPx: 1 })).toThrow();
  });
});

describe('motion blur', () => {
  it('2500 mm/s robot, 100 µs, 0.015 mm/px → 0.25 mm = 16.67 px', () => {
    const r = motionBlur(2500, 100e-6, 0.015);
    expect(r.blurMm).toBeCloseTo(0.25, 12);
    expect(r.blurPx).toBeCloseTo(16.6667, 4);
  });
  it('max exposure for 1 px blur = 6 µs', () => {
    expect(maxExposureForBlur(2500, 1, 0.015)).toBeCloseTo(6e-6, 15);
  });
  it('round trip exposure ↔ blur ↔ speed', () => {
    const t = maxExposureForBlur(1234, 0.5, 0.02);
    expect(motionBlur(1234, t, 0.02).blurPx).toBeCloseTo(0.5, 12);
    expect(maxSpeedForBlur(t, 0.5, 0.02)).toBeCloseTo(1234, 8);
  });
  it('zero speed means zero blur; invalid throws', () => {
    expect(motionBlur(0, 1, 0.01).blurPx).toBe(0);
    expect(() => motionBlur(-1, 1, 0.01)).toThrow();
    expect(() => motionBlur(1, NaN, 0.01)).toThrow();
    expect(() => maxExposureForBlur(0, 1, 0.01)).toThrow();
    expect(() => motionBlur(1, 1, Infinity)).toThrow();
  });
});
