import { describe, expect, it } from 'vitest';
import { blurDiameter, depthOfField, opticalBench, thinLensImage } from './optics';

describe('thinLensImage', () => {
  it('solves 1/f = 1/u + 1/v', () => {
    const r = thinLensImage(50, 100);
    expect(r.v).toBeCloseTo(100, 9);
    expect(r.m).toBeCloseTo(-1, 9);
    expect(r.kind).toBe('real');
    const r2 = thinLensImage(25, 500);
    expect(1 / 500 + 1 / r2.v).toBeCloseTo(1 / 25, 12);
  });
  it('u = f puts the image at infinity', () => {
    const r = thinLensImage(50, 50);
    expect(r.v).toBe(Infinity);
    expect(r.kind).toBe('infinity');
  });
  it('u < f gives an upright, magnified virtual image', () => {
    const r = thinLensImage(50, 25);
    expect(r.v).toBeCloseTo(-50, 9);
    expect(r.kind).toBe('virtual');
    expect(r.m).toBeCloseTo(2, 9);
  });
  it('rejects non-physical input', () => {
    expect(() => thinLensImage(0, 10)).toThrow();
    expect(() => thinLensImage(10, 0)).toThrow();
  });
});

describe('blurDiameter', () => {
  it('is zero in focus and grows linearly with defocus', () => {
    expect(blurDiameter(10, 100, 100)).toBe(0);
    expect(blurDiameter(10, 100, 101)).toBeCloseTo(0.1, 12);
    expect(blurDiameter(10, 100, 99)).toBeCloseTo(0.1, 12);
  });
  it('zero aperture (pinhole) never blurs', () => {
    expect(blurDiameter(0, 100, 150)).toBe(0);
  });
  it('collimated and diverging beams', () => {
    expect(blurDiameter(10, Infinity, 50)).toBe(10);
    expect(blurDiameter(10, -50, 50)).toBeCloseTo(20, 12);
  });
});

describe('depthOfField', () => {
  it('matches the classical hyperfocal formulas (50 mm f/2, c = 0.03 mm, focus 2 m)', () => {
    const f = 50, N = 2, c = 0.03, u = 2000;
    const s = (u * f) / (u - f);
    const dof = depthOfField(f, f / N, s, c);
    const H = (f * f) / (N * c) + f;
    expect(dof.hyperfocal).toBeCloseTo(H, 6);
    expect(dof.focus).toBeCloseTo(u, 6);
    expect(dof.near!).toBeCloseTo((u * (H - f)) / (H + u - 2 * f), 6);
    expect(dof.far).toBeCloseTo((u * (H - f)) / (H - u), 6);
  });
  it('focusing at the hyperfocal distance gives far = ∞ and near ≈ H/2', () => {
    const f = 50, D = 25, c = 0.03;
    const H = (f * D) / c + f;
    const s = (H * f) / (H - f);
    const dof = depthOfField(f, D, s, c);
    expect(dof.far).toBe(Infinity);
    expect(dof.near!).toBeCloseTo(H / 2, 3);
  });
  it('zero aperture → infinite depth of field', () => {
    const dof = depthOfField(50, 0, 55, 0.005);
    expect(dof.near).toBe(0);
    expect(dof.far).toBe(Infinity);
  });
  it('sensor far inside f with tiny CoC → nothing sharp', () => {
    const dof = depthOfField(50, 25, 40, 0.001);
    expect(dof.near).toBeNull();
    expect(dof.focus).toBe(Infinity);
  });
  it('blur at the near/far limits equals the CoC', () => {
    const f = 16, D = 4, s = 17, c = 0.01;
    const dof = depthOfField(f, D, s, c);
    const vNear = thinLensImage(f, dof.near!).v;
    const vFar = thinLensImage(f, dof.far).v;
    expect(blurDiameter(D, vNear, s)).toBeCloseTo(c, 9);
    expect(blurDiameter(D, vFar, s)).toBeCloseTo(c, 9);
  });
});

describe('opticalBench', () => {
  it('reports magnification, defocus, fit and blur in pixels', () => {
    const r = opticalBench({ f: 50, u: 100, s: 101, D: 10, h: 4, sensorH: 8, pitchUm: 5, coc: 0.005 });
    expect(r.imageH).toBeCloseTo(-4, 9);
    expect(r.defocus).toBeCloseTo(1, 9);
    expect(r.blur).toBeCloseTo(0.1, 9);
    expect(r.blurPx).toBeCloseTo(20, 6);
    expect(r.fNumber).toBe(5);
    expect(r.fits).toBe(false); // chief ray hits at −4.04 mm, sensor half-height 4 mm
  });
  it('virtual image: defocus is undefined, not a crash', () => {
    const r = opticalBench({ f: 50, u: 30, s: 60, D: 10, h: 4, sensorH: 8, pitchUm: 5, coc: 0.005 });
    expect(r.kind).toBe('virtual');
    expect(Number.isNaN(r.defocus)).toBe(true);
    expect(r.blur).toBeGreaterThan(10);
  });
});
