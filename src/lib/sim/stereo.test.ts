import { describe, expect, it } from 'vitest';
import { depthError, depthErrorCurve, depthFromDisparity, focalPx, minDepth, stereo } from './stereo';

const base = { B: 100, fMm: 8, pitchUm: 4, X: 0, Z: 1000, dd: 0.25, dMax: 128, widthPx: 2000 };

describe('stereo', () => {
  it('f in pixels', () => {
    expect(focalPx(8, 4)).toBe(2000);
  });
  it('d = f·B/Z and Z recovered from d', () => {
    const r = stereo(base);
    expect(r.d).toBeCloseTo(200, 9);
    expect(r.zFromD).toBeCloseTo(1000, 9);
    expect(r.xL).toBeCloseTo(100, 9);
    expect(r.xR).toBeCloseTo(-100, 9);
  });
  it('disparity does not depend on lateral position X', () => {
    expect(stereo({ ...base, X: 250 }).d).toBeCloseTo(200, 9);
  });
  it('ΔZ ≈ Z²Δd/(fB) and is bracketed by the exact interval', () => {
    const r = stereo(base);
    expect(r.dz).toBeCloseTo((1000 * 1000 * 0.25) / (2000 * 100), 9);
    expect(r.zNear).toBeLessThan(1000);
    expect(r.zFar).toBeGreaterThan(1000);
    expect((r.zFar - r.zNear) / 2).toBeCloseTo(r.dz, 2);
  });
  it('error quadruples when Z doubles', () => {
    expect(depthError(2000, 100, 2000, 1) / depthError(2000, 100, 1000, 1)).toBeCloseTo(4, 12);
  });
  it('minimum depth for a disparity search range', () => {
    expect(minDepth(2000, 100, 128)).toBeCloseTo(1562.5, 9);
    expect(minDepth(2000, 100, 0)).toBe(Infinity);
    expect(stereo(base).zMin).toBeCloseTo(1562.5, 9);
  });
  it('edge cases: zero disparity → infinite depth; uncertainty larger than d → far = ∞', () => {
    expect(depthFromDisparity(2000, 100, 0)).toBe(Infinity);
    expect(stereo({ ...base, Z: 1e6, dd: 1 }).zFar).toBe(Infinity);
    expect(() => stereo({ ...base, Z: 0 })).toThrow();
    expect(() => stereo({ ...base, B: 0 })).toThrow();
  });
  it('visibility check', () => {
    expect(stereo(base).visible).toBe(true);
    expect(stereo({ ...base, X: 600 }).visible).toBe(false);
  });
  it('curve is monotone increasing', () => {
    const c = depthErrorCurve(2000, 100, 0.25, 200, 5000, 30);
    expect(c).toHaveLength(30);
    for (let i = 1; i < c.length; i++) expect(c[i].dz).toBeGreaterThan(c[i - 1].dz);
  });
});
