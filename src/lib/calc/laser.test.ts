import { describe, expect, it } from 'vitest';
import { encoderTrigger, maxSpeedForPitch, profilePitch, requiredProfileRate } from './laser';
import { speedToMmPerS } from './measurement';

describe('profile pitch', () => {
  it('robot 2500 mm/s @ 1 kHz → 2.5 mm; @ 10 kHz → 0.25 mm', () => {
    expect(profilePitch(2500, 1000)).toBe(2.5);
    expect(profilePitch(2500, 10000)).toBe(0.25);
  });
  it('conveyor 30 m/min @ 2 kHz → 0.25 mm', () => {
    expect(profilePitch(speedToMmPerS(30, 'm/min'), 2000)).toBeCloseTo(0.25, 12);
  });
  it('required rate and max speed are inverses', () => {
    expect(requiredProfileRate(2500, 0.1)).toBeCloseTo(25000, 9);
    expect(maxSpeedForPitch(2.5, 1000)).toBe(2500);
    expect(profilePitch(requiredProfileRate(777, 0.3), requiredProfileRate(777, 0.3))).toBeGreaterThan(0);
    expect(profilePitch(777, requiredProfileRate(777, 0.3))).toBeCloseTo(0.3, 12);
  });
  it('invalid inputs', () => {
    for (const bad of [0, -1, NaN, Infinity]) {
      expect(() => profilePitch(2500, bad)).toThrow();
      expect(() => requiredProfileRate(2500, bad)).toThrow();
    }
    expect(() => profilePitch(-1, 100)).toThrow();
    expect(profilePitch(0, 100)).toBe(0);
  });
});

describe('encoder triggering', () => {
  it('100 pulses/mm ×4, 0.1 mm pitch → divider 40, exact pitch', () => {
    const r = encoderTrigger({ speedMmPerS: 2500, targetPitchMm: 0.1, pulsesPerMm: 100, edgeMultiplier: 4, rounding: 'floor' });
    expect(r.countsPerMm).toBe(400);
    expect(r.divider).toBe(40);
    expect(r.actualPitchMm).toBe(0.1);
    expect(r.profileRateHz).toBeCloseTo(25000, 9);
    expect(r.encoderFreqHz).toBe(250000);
    expect(r.countRateHz).toBe(1e6);
  });
  it('non-integer divider: floor gives finer pitch, ceil coarser', () => {
    const base = { speedMmPerS: 1000, targetPitchMm: 0.25, pulsesPerMm: 10, edgeMultiplier: 1 };
    const f = encoderTrigger({ ...base, rounding: 'floor' });
    const c = encoderTrigger({ ...base, rounding: 'ceil' });
    const r = encoderTrigger({ ...base, rounding: 'round' });
    expect(f.divider).toBe(2);
    expect(f.actualPitchMm).toBe(0.2);
    expect(c.divider).toBe(3);
    expect(c.actualPitchMm).toBeCloseTo(0.3, 12);
    expect(r.divider).toBe(3);
  });
  it('encoder too coarse throws', () => {
    expect(() => encoderTrigger({ speedMmPerS: 1, targetPitchMm: 0.01, pulsesPerMm: 10, edgeMultiplier: 1, rounding: 'floor' })).toThrow(/coarse/);
    expect(() => encoderTrigger({ speedMmPerS: 1, targetPitchMm: 0.01, pulsesPerMm: 10, edgeMultiplier: 3, rounding: 'floor' })).toThrow();
  });
});
