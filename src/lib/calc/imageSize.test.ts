import { describe, expect, it } from 'vitest';
import { rawImageSize } from './imageSize';
import def from '@/calculators/defs/05-raw-image-size';
import { validateInputs } from '@/components/calculator/CalculatorView';

describe('rawImageSize', () => {
  it('1000×1000 worked examples', () => {
    expect(rawImageSize({ width: 1000, height: 1000, formatId: 'Mono8' }).totalBytes).toBe(1e6);
    expect(rawImageSize({ width: 1000, height: 1000, formatId: 'BayerRG10p' }).totalBytes).toBe(1.25e6);
    expect(rawImageSize({ width: 1000, height: 1000, formatId: 'RGB16' }).totalBytes).toBe(6e6);
  });
  it('custom bpp and metadata', () => {
    expect(rawImageSize({ width: 10, height: 10, formatId: 'custom', bitsPerPixel: 4, metadataBytes: 50 }).totalBytes).toBe(100);
  });
  it('rejects invalid input', () => {
    expect(() => rawImageSize({ width: 0, height: 10, formatId: 'Mono8' })).toThrow();
    expect(() => rawImageSize({ width: 10, height: 10, formatId: 'custom', bitsPerPixel: 0 })).toThrow();
  });
});

describe('raw-image-size calculator def', () => {
  it('every preset computes without error', () => {
    for (const p of def.presets) {
      const raw = Object.fromEntries(def.inputs.map((i) => [i.key, typeof i.default === 'boolean' ? i.default : String(p.values[i.key] ?? i.default)]));
      const { values, errors } = validateInputs(def, raw, p.mode ?? 'default');
      expect(errors).toEqual({});
      expect(def.compute(values, p.mode ?? 'default').results.length).toBeGreaterThan(0);
    }
  });
  it('validation flags negative / non-integer / empty values', () => {
    const base = Object.fromEntries(def.inputs.map((i) => [i.key, String(i.default)]));
    expect(validateInputs(def, { ...base, width: '-5' }, 'default').errors.width).toBeDefined();
    expect(validateInputs(def, { ...base, width: '10.5' }, 'default').errors.width).toBeDefined();
    expect(validateInputs(def, { ...base, height: '' }, 'default').errors.height).toBeDefined();
    expect(validateInputs(def, { ...base, width: '1e9', height: '1e9' }, 'default').errors).toEqual({});
  });
});
