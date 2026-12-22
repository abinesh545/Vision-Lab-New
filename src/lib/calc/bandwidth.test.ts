import { describe, expect, it } from 'vitest';
import { bitsPerPixelOf, cameraBandwidth, frameBytes, maxFpsOnLink, multiCameraBandwidth } from './bandwidth';
import { compareInterfaces, getInterface, interfaceCapacity, INTERFACES, linkStatus } from './interfaces';
import { fpsToInterval, intervalToFps, maxFrameRate } from './acquisition';

const PX5 = 2448 * 2048; // 5 013 504

describe('acquisition timing', () => {
  it('fps ↔ interval round trip', () => {
    expect(fpsToInterval(60)).toBeCloseTo(1 / 60, 15);
    expect(intervalToFps(0.002)).toBeCloseTo(500, 9);
    expect(intervalToFps(fpsToInterval(37.5))).toBeCloseTo(37.5, 12);
    expect(() => fpsToInterval(0)).toThrow();
    expect(() => intervalToFps(NaN)).toThrow();
  });
  it('overlapped vs non-overlapped', () => {
    expect(maxFrameRate({ exposureS: 0.01, readoutS: 0.02, overlapped: false }).maxFps).toBeCloseTo(33.3333, 3);
    const o = maxFrameRate({ exposureS: 0.01, readoutS: 0.02, overlapped: true });
    expect(o.maxFps).toBeCloseTo(50, 9);
    expect(o.limitedBy).toBe('readout');
  });
  it('link limit: 5 MP Mono8 on ~115 MB/s GigE ≈ 22.9 fps', () => {
    const r = maxFrameRate({ exposureS: 0.001, readoutS: 0.005, overlapped: true, frameBytes: PX5, linkBytesPerS: 115e6 });
    expect(r.maxFps).toBeCloseTo(22.938, 2);
    expect(r.limitedBy).toBe('link');
  });
});

describe('cameraBandwidth', () => {
  it('5 MP Mono8 @ 60 fps', () => {
    const r = cameraBandwidth({ pixels: PX5, bitsPerPixel: 8, fps: 60 });
    expect(r.payloadBytesPerS).toBe(300_810_240);
    expect(r.payloadBitsPerS).toBe(2_406_481_920);
  });
  it('overhead, margin, packed and compression', () => {
    const r = cameraBandwidth({ pixels: PX5, bitsPerPixel: 12, fps: 60, overheadPct: 5, marginPct: 20 });
    expect(r.payloadBytesPerS).toBeCloseTo(451_215_360, 3);
    expect(r.requiredBitsPerS).toBeCloseTo(451_215_360 * 8 * 1.05 * 1.2, 0);
    expect(cameraBandwidth({ pixels: 1e6, bitsPerPixel: 24, fps: 10, compression: { kind: 'ratio', ratio: 20 } }).payloadBytesPerS).toBeCloseTo(1.5e6, 6);
    const s = cameraBandwidth({ pixels: 20e6, bitsPerPixel: 24, fps: 10, compression: { kind: 'size', frameBytes: 2.887e6 } });
    expect(s.payloadBytesPerS).toBeCloseTo(28.87e6, 3);
    expect(s.compressionRatio).toBeCloseTo(60e6 / 2.887e6, 9);
  });
  it('MB vs Mbit consistency and helpers', () => {
    expect(frameBytes(1e6, 10)).toBe(1.25e6);
    expect(bitsPerPixelOf('Mono12p')).toBe(12);
    expect(bitsPerPixelOf('custom', 7)).toBe(7);
    expect(maxFpsOnLink(1e9, 1e6, 0)).toBe(125);
  });
  it('rejects invalid', () => {
    expect(() => cameraBandwidth({ pixels: 0, bitsPerPixel: 8, fps: 1 })).toThrow();
    expect(() => cameraBandwidth({ pixels: 1, bitsPerPixel: 8, fps: Infinity })).toThrow();
    expect(() => cameraBandwidth({ pixels: 1, bitsPerPixel: 8, fps: 1, compression: { kind: 'ratio', ratio: 0 } })).toThrow();
    expect(() => bitsPerPixelOf('custom')).toThrow();
  });
  it('extremely large values stay finite', () => {
    expect(cameraBandwidth({ pixels: 1e18, bitsPerPixel: 8, fps: 1 }).payloadBytesPerS).toBe(1e18);
  });
});

describe('multiCameraBandwidth', () => {
  it('4 × 5 MP Mono8 @ 10 fps on GigE (920 Mbit/s usable)', () => {
    const r = multiCameraBandwidth({ cameras: 4, frameBytes: PX5, fps: 10, usableBitsPerS: 0.92e9 });
    expect(r.aggregateBitsPerS).toBeCloseTo(1_604_321_280, 0);
    expect(r.utilisation).toBeGreaterThan(1);
    expect(r.maxFpsPerCamera).toBeCloseTo(0.92e9 / (4 * PX5 * 8), 9);
    expect(r.maxCameras).toBe(2);
  });
  it('rejects fractional camera count', () => {
    expect(() => multiCameraBandwidth({ cameras: 1.5, frameBytes: 1, fps: 1, usableBitsPerS: 1 })).toThrow();
  });
});

describe('interfaces', () => {
  it('nominal rates match the standards', () => {
    expect(getInterface('usb2').nominalBitsPerS).toBe(480e6);
    expect(getInterface('usb5').nominalBitsPerS).toBe(5e9);
    expect(getInterface('gige').nominalBitsPerS).toBe(1e9);
    expect(getInterface('cl-base').nominalBitsPerS / 8).toBe(255e6);
    expect(getInterface('cl-medium').nominalBitsPerS / 8).toBe(510e6);
    expect(getInterface('cl-full').nominalBitsPerS / 8).toBe(680e6);
    expect(getInterface('cl-deca').nominalBitsPerS / 8).toBe(850e6);
    expect(getInterface('cxp6').nominalBitsPerS).toBe(6.25e9);
    expect(getInterface('cxp12').nominalBitsPerS).toBe(12.5e9);
    expect(() => getInterface('nope')).toThrow();
  });
  it('usable never exceeds after-encoding capacity', () => {
    for (const s of INTERFACES) {
      const c = interfaceCapacity(s);
      expect(c.usableBitsPerS).toBeLessThanOrEqual(c.afterEncodingBitsPerS + 1e-6);
      expect(s.defaultUsableFraction).toBeGreaterThan(0);
      expect(s.source.url).toMatch(/^https:/);
    }
  });
  it('USB 5Gbps after 8b/10b = 4 Gbit/s; CXP-12 ×4 lanes', () => {
    expect(interfaceCapacity(getInterface('usb5')).afterEncodingBitsPerS).toBe(4e9);
    expect(interfaceCapacity(getInterface('cxp12'), { lanes: 4 }).afterEncodingBitsPerS).toBe(40e9);
    expect(interfaceCapacity(getInterface('mipi'), { lanes: 2, laneRateBitsPerS: 1.5e9, usableFraction: 1 }).usableBitsPerS).toBe(3e9);
    expect(() => interfaceCapacity(getInterface('gige'), { usableFraction: 1.5 })).toThrow();
  });
  it('5 MP @ 60 fps Mono8: GigE insufficient, USB 5Gbps OK', () => {
    const rows = compareInterfaces(2_406_481_920, { marginFraction: 0.2 });
    expect(rows.find((r) => r.spec.id === 'gige')!.status).toBe('insufficient');
    expect(rows.find((r) => r.spec.id === 'usb5')!.status).toBe('ok');
    expect(rows.find((r) => r.spec.id === 'usb2')!.utilisation).toBeGreaterThan(5);
  });
  it('linkStatus thresholds', () => {
    expect(linkStatus(80, 100, 0.2)).toBe('ok');
    expect(linkStatus(90, 100, 0.2)).toBe('marginal');
    expect(linkStatus(101, 100, 0.2)).toBe('insufficient');
  });
});
