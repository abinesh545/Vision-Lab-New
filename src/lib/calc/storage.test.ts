import { describe, expect, it } from 'vitest';
import { diskWriteThroughput, recordingTime, requiredSpace, storageCapacity } from './storage';
import { laneRateRequired, lanesRequired, mipiDemand, mipiMaxFps } from './mipi';

describe('storageCapacity', () => {
  it('1000×1000 Mono8, 10 fps, 8 h, 30 days, 20 % margin', () => {
    const r = storageCapacity({ imageBytes: 1e6, fps: 10, cameras: 1, hoursPerDay: 8, retentionDays: 30, marginPct: 20 });
    expect(r.bytesPerSecond).toBe(1e7);
    expect(r.bytesPerHour).toBe(3.6e10);
    expect(r.bytesPerDay).toBe(2.88e11);
    expect(r.bytesPerShift).toBe(2.88e11);
    expect(r.bytesPerMonth).toBe(8.64e12);
    expect(r.retainedBytes).toBe(8.64e12);
    expect(r.requiredBytes).toBeCloseTo(1.0368e13, 0);
    expect(r.requiredBytes / 1024 ** 4).toBeCloseTo(9.4296, 3);
    expect(r.imagesRetained).toBe(8_640_000);
  });
  it('duty cycle, cameras and metadata scale linearly', () => {
    const r = storageCapacity({ imageBytes: 2.887e6, metadataBytes: 1000, fps: 1, cameras: 4, hoursPerDay: 24, dutyCyclePct: 50, retentionDays: 1 });
    expect(r.bytesPerImage).toBe(2.888e6);
    expect(r.bytesPerDay).toBeCloseTo(2.888e6 * 4 * 0.5 * 86400, 0);
  });
  it('rejects invalid', () => {
    expect(() => storageCapacity({ imageBytes: 1, fps: 1, cameras: 1, hoursPerDay: 25, retentionDays: 1 })).toThrow();
    expect(() => storageCapacity({ imageBytes: 1, fps: 1, cameras: 0, hoursPerDay: 8, retentionDays: 1 })).toThrow();
    expect(() => storageCapacity({ imageBytes: NaN, fps: 1, cameras: 1, hoursPerDay: 8, retentionDays: 1 })).toThrow();
    expect(() => storageCapacity({ imageBytes: 1, fps: 1, cameras: 1, hoursPerDay: 8, retentionDays: 1, dutyCyclePct: 0 })).toThrow();
  });
});

describe('recording time', () => {
  it('round trip', () => {
    expect(recordingTime(4e12, 400e6)).toBe(10_000);
    expect(requiredSpace(10_000, 400e6)).toBe(4e12);
    expect(recordingTime(requiredSpace(8 * 3600, 30e6), 30e6)).toBeCloseTo(28_800, 9);
    expect(() => recordingTime(0, 1)).toThrow();
    expect(() => requiredSpace(1, Infinity)).toThrow();
  });
});

describe('diskWriteThroughput', () => {
  it('5 MP Mono8 @ 60 fps on 1000 MB/s derated 50 %', () => {
    const r = diskWriteThroughput({ fileBytes: 5_013_504, filesPerS: 60, diskBytesPerS: 1e9, deratingPct: 50 });
    expect(r.requiredBytesPerS).toBe(300_810_240);
    expect(r.effectiveDiskBytesPerS).toBe(5e8);
    expect(r.utilisation).toBeCloseTo(0.60162, 5);
    expect(r.estimatedIops).toBe(60 * (5 + 2));
  });
  it('rejects 100 % derating', () => {
    expect(() => diskWriteThroughput({ fileBytes: 1, filesPerS: 1, diskBytesPerS: 1, deratingPct: 100 })).toThrow();
  });
});

describe('MIPI lanes', () => {
  it('1080p60 RAW10 + 20 %', () => {
    const d = mipiDemand({ width: 1920, height: 1080, bitsPerPixel: 10, fps: 60, overheadPct: 20 });
    expect(d.payloadBitsPerS).toBe(1_244_160_000);
    expect(d.requiredBitsPerS).toBeCloseTo(1_492_992_000, 0);
    expect(lanesRequired(d.requiredBitsPerS, 1.5e9)).toBe(1);
    expect(lanesRequired(d.requiredBitsPerS, 1e9)).toBe(2);
    expect(lanesRequired(3e9, 1.5e9)).toBe(2);
    expect(laneRateRequired(d.requiredBitsPerS, 2)).toBeCloseTo(746_496_000, 0);
  });
  it('max fps round trip', () => {
    const f = mipiMaxFps(2448, 2048, 12, 4, 2.5e9, 15);
    const d = mipiDemand({ width: 2448, height: 2048, bitsPerPixel: 12, fps: f, overheadPct: 15 });
    expect(d.requiredBitsPerS).toBeCloseTo(1e10, 0);
    expect(() => mipiMaxFps(1, 1, 8, 0, 1e9)).toThrow();
    expect(() => lanesRequired(0, 1)).toThrow();
  });
});
