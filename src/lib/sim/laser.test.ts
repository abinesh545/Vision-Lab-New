import { describe, expect, it } from 'vitest';
import { heightAt, isOccluded, pitch, pointCloud, profileAt, profileCount, profilesAtTime, rateForPitch, scanSummary, type ScanParams } from './laser';

const s: ScanParams = { shape: 'box', speed: 100, rate: 200, scanLength: 100, pointsPerProfile: 81, occlusion: false, angleDeg: 30, bytesPerPoint: 2 };

describe('laser profile scan', () => {
  it('pitch = v / fs and the inverse', () => {
    expect(pitch(100, 200)).toBe(0.5);
    expect(rateForPitch(100, 0.5)).toBe(200);
    expect(pitch(100, 0)).toBe(Infinity);
  });
  it('profile count, points and data rate', () => {
    const r = scanSummary(s);
    expect(r.profiles).toBe(201);
    expect(r.points).toBe(201 * 81);
    expect(profileCount(100, 0.3)).toBe(334);
    expect(profileCount(100, Infinity)).toBe(1);
    expect(r.pointsPerSecond).toBe(16200);
    expect(r.bytesPerSecond).toBe(32400);
    expect(r.scanTime).toBe(1);
    expect(r.lateralSpacing).toBe(1);
  });
  it('zero speed: pitch 0, profiles never advance, scan never ends', () => {
    const r = scanSummary({ ...s, speed: 0 });
    expect(r.pitch).toBe(0);
    expect(r.profiles).toBe(Infinity);
    expect(r.scanTime).toBe(Infinity);
    expect(pointCloud({ ...s, speed: 0 }, Infinity)).toEqual([]);
  });
  it('profiles collected over time saturate at the total', () => {
    expect(profilesAtTime(s, 0)).toBe(1);
    expect(profilesAtTime(s, 0.5)).toBe(101);
    expect(profilesAtTime(s, 10)).toBe(201);
    expect(profilesAtTime(s, -1)).toBe(0);
  });
  it('shapes have the expected heights', () => {
    expect(heightAt('box', 50, 0)).toBe(20);
    expect(heightAt('box', 10, 0)).toBe(0);
    expect(heightAt('box', 50, 30)).toBe(0);
    expect(heightAt('cylinder', 50, 0)).toBe(50);
    expect(heightAt('wedge', 80, 0)).toBe(30);
    expect(heightAt('step', 40, 0)).toBe(10);
    expect(heightAt('step', 60, 0)).toBe(25);
  });
  it('profile points span the field and capture the box height', () => {
    const p = profileAt(s, 50);
    expect(p).toHaveLength(81);
    expect(p[0].y).toBe(-40);
    expect(p[80].y).toBe(40);
    expect(p[40].z).toBe(20);
  });
  it('occlusion: the belt right in front of the box (camera downstream) is hidden', () => {
    expect(isOccluded('box', 15, 0, 30)).toBe(true);
    expect(isOccluded('box', 50, 0, 30)).toBe(false);
    expect(isOccluded('box', 90, 0, 30)).toBe(false);
    expect(isOccluded('box', 15, 0, 0)).toBe(false);
    // shadow length ≈ h·tanθ = 20·tan30° ≈ 11.5 mm
    expect(isOccluded('box', 9.5, 0, 30)).toBe(true);
    expect(isOccluded('box', 7.5, 0, 30)).toBe(false);
    const occ = profileAt({ ...s, occlusion: true }, 15);
    expect(occ.length).toBeLessThan(81);
  });
});
