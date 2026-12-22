import { describe, expect, it } from 'vitest';
import { CALCULATORS } from './registry';
import { validateInputs } from '@/components/calculator/CalculatorView';
import type { CalculatorDef } from './types';

const rawFor = (def: CalculatorDef, values: Record<string, unknown> = {}) =>
  Object.fromEntries(def.inputs.map((i) => {
    const v = values[i.key] ?? i.default;
    return [i.key, typeof v === 'boolean' ? v : String(v)];
  })) as Record<string, string | boolean>;

/** Framework-level guarantees that every calculator must satisfy. */
describe.each(CALCULATORS.map((c) => [c.id, c] as const))('calculator %s', (_id, def) => {
  const modes = def.modes?.map((m) => m.id) ?? ['default'];

  it('has complete documentation', () => {
    expect(def.title).toBeTruthy();
    expect(def.formula).toBeTruthy();
    expect(def.variables.length).toBeGreaterThan(0);
    expect(def.assumptions.length).toBeGreaterThan(0);
    expect(def.presets.length).toBeGreaterThan(0);
    expect(new Set(def.inputs.map((i) => i.key)).size).toBe(def.inputs.length);
  });

  it.each(modes)('defaults compute in mode %s', (mode) => {
    const { values, errors } = validateInputs(def, rawFor(def), mode);
    expect(errors).toEqual({});
    const out = def.compute(values, mode);
    expect(out.results.length).toBeGreaterThan(0);
    for (const r of out.results) if (typeof r.value === 'number') expect(Number.isNaN(r.value), r.label).toBe(false);
  });

  it('every preset validates and computes', () => {
    for (const p of def.presets) {
      const mode = p.mode ?? modes[0];
      const { values, errors } = validateInputs(def, rawFor(def, p.values), mode);
      expect(errors, p.name).toEqual({});
      expect(() => def.compute(values, mode), p.name).not.toThrow();
    }
  });

  it('rejects empty and non-numeric input for every visible numeric field', () => {
    for (const mode of modes) {
      for (const input of def.inputs.filter((i) => (!i.type || i.type === 'number') && (!i.modes || i.modes.includes(mode)))) {
        expect(validateInputs(def, rawFor(def, { [input.key]: '' }), mode).errors[input.key]).toBeDefined();
        expect(validateInputs(def, rawFor(def, { [input.key]: 'abc' }), mode).errors[input.key]).toBeDefined();
        if (input.min !== undefined) expect(validateInputs(def, rawFor(def, { [input.key]: input.min - 1 }), mode).errors[input.key]).toBeDefined();
      }
    }
  });
});

describe('calculator collection', () => {
  it('has unique ids and numbers', () => {
    expect(new Set(CALCULATORS.map((c) => c.id)).size).toBe(CALCULATORS.length);
    expect(new Set(CALCULATORS.map((c) => c.number)).size).toBe(CALCULATORS.length);
  });
});
