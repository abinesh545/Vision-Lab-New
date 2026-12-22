import { describe, expect, it } from 'vitest';
import {
  angularFovDeg,
  conjugatesFromFM,
  conjugatesFromFU,
  conjugatesFromUV,
  fieldOfView,
  focalLength,
  magnificationFromSizes,
  objectDistance,
  sensorSizeFromPixels,
} from './optics';

describe('thin-lens optics — worked example u = 300 mm, s = 10 mm, FOV = 20 mm', () => {
  it('focal length', () => {
    const r = focalLength(300, 10, 20);
    expect(r.m).toBe(0.5);
    expect(r.f).toBeCloseTo(100, 12);
    expect(r.fPinhole).toBe(150);
    expect(r.v).toBe(150);
  });
  it('field of view', () => {
    const r = fieldOfView(10, 100, 300);
    expect(r.m).toBeCloseTo(0.5, 12);
    expect(r.fov).toBeCloseTo(20, 12);
    expect(r.fovPinhole).toBe(30);
    expect(r.v).toBeCloseTo(150, 12);
  });
  it('object distance', () => {
    const r = objectDistance(100, 10, 20);
    expect(r.u).toBeCloseTo(300, 12);
    expect(r.v).toBeCloseTo(150, 12);
    expect(r.uPinhole).toBe(200);
    expect(r.extension).toBeCloseTo(50, 12);
  });
  it('conjugates satisfy 1/f = 1/u + 1/v', () => {
    for (const c of [conjugatesFromFU(100, 300), conjugatesFromFM(100, 0.5), conjugatesFromUV(300, 150)]) {
      expect(1 / c.f).toBeCloseTo(1 / c.u + 1 / c.v, 12);
      expect(c.m).toBeCloseTo(c.v / c.u, 12);
      expect(c.f).toBeCloseTo(100, 9);
    }
  });
  it('1:1 imaging puts the object at 2f', () => {
    const c = conjugatesFromFM(50, 1);
    expect(c.u).toBe(100);
    expect(c.v).toBe(100);
  });
});

describe('case study: FOV 15 mm with a 2/3" 5 MP sensor (8.45 mm) at 200 mm', () => {
  it('f ≈ 72.1 mm thin lens, 112.7 mm pinhole', () => {
    const r = focalLength(200, 8.4456, 15);
    expect(r.m).toBeCloseTo(0.56304, 5);
    expect(r.f).toBeCloseTo((200 * 0.56304) / 1.56304, 2);
    expect(r.fPinhole).toBeCloseTo(112.608, 3);
  });
});

describe('round trips', () => {
  it('focal length → FOV → distance', () => {
    for (const [u, s, fov] of [[300, 10, 20], [500, 8.8, 100], [120, 5.6, 15], [1e6, 36, 5e4]]) {
      const { f } = focalLength(u, s, fov);
      expect(fieldOfView(s, f, u).fov).toBeCloseTo(fov, 6);
      expect(objectDistance(f, s, fov).u / u).toBeCloseTo(1, 9);
    }
  });
  it('magnification & sensor helpers', () => {
    expect(magnificationFromSizes(7.07, 15)).toBeCloseTo(0.471333, 6);
    expect(sensorSizeFromPixels(2448, 3.45)).toBeCloseTo(8.4456, 10);
  });
  it('angular FOV', () => {
    expect(angularFovDeg(20, 10)).toBeCloseTo(90, 10);
    expect(angularFovDeg(1e-9, 1e9)).toBeGreaterThan(0);
  });
});

describe('invalid inputs', () => {
  it('throws for zero, negative, NaN, Infinity', () => {
    for (const bad of [0, -1, NaN, Infinity, -Infinity]) {
      expect(() => focalLength(bad, 10, 20)).toThrow();
      expect(() => focalLength(300, bad, 20)).toThrow();
      expect(() => focalLength(300, 10, bad)).toThrow();
      expect(() => fieldOfView(10, bad, 300)).toThrow();
      expect(() => objectDistance(bad, 10, 20)).toThrow();
      expect(() => angularFovDeg(bad, 10)).toThrow();
    }
  });
  it('object inside focal length has no real image', () => {
    expect(() => conjugatesFromFU(100, 100)).toThrow(/real image/);
    expect(() => fieldOfView(10, 100, 50)).toThrow();
  });
  it('extremely large values stay finite', () => {
    const r = focalLength(1e9, 1e9, 1e9);
    expect(r.f).toBeCloseTo(5e8, 0);
  });
});
