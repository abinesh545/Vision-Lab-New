import { describe, expect, it } from 'vitest';
import katex from 'katex';
import { FORMULAS, FORMULA_CATEGORIES } from '@/data/formulas';
import { CALCULATORS } from '@/calculators/registry';
import { MODULE_INDEX } from '@/content/domains';

const render = (tex: string) => katex.renderToString(tex, { throwOnError: true, strict: 'ignore' });

/** Extract $…$ and $$…$$ math from a Markdown string. */
function mathIn(md: string): string[] {
  const out: string[] = [];
  const re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(md))) out.push((m[1] ?? m[2]).trim());
  return out;
}

describe('formula library', () => {
  it('has ≥ 60 formulas with unique kebab-case ids', () => {
    expect(FORMULAS.length).toBeGreaterThanOrEqual(60);
    expect(new Set(FORMULAS.map((f) => f.id)).size).toBe(FORMULAS.length);
    for (const f of FORMULAS) expect(f.id, f.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
  it('covers every category', () => {
    for (const c of FORMULA_CATEGORIES) expect(FORMULAS.some((f) => f.category === c), c).toBe(true);
    for (const f of FORMULAS) expect(FORMULA_CATEGORIES, f.id).toContain(f.category);
  });
  it('every entry is complete and links resolve', () => {
    const calcIds = new Set(CALCULATORS.map((c) => c.id));
    const moduleIds = new Set(MODULE_INDEX.map((m) => m.id));
    for (const f of FORMULAS) {
      expect(f.name && f.latex && f.workedExample && f.useCase, f.id).toBeTruthy();
      expect(f.variables.length, f.id).toBeGreaterThan(0);
      expect(f.assumptions.length, f.id).toBeGreaterThan(0);
      expect(f.commonMistakes.length, f.id).toBeGreaterThan(0);
      if (f.calcId) expect(calcIds.has(f.calcId), `${f.id} → ${f.calcId}`).toBe(true);
      if (f.moduleId) expect(moduleIds.has(f.moduleId), `${f.id} → ${f.moduleId}`).toBe(true);
    }
  });
  it('all LaTeX renders (formula, variables, worked-example math)', () => {
    for (const f of FORMULAS) {
      expect(() => render(f.latex), f.id).not.toThrow();
      for (const v of f.variables) expect(() => render(v.latex ?? v.symbol), `${f.id}:${v.symbol}`).not.toThrow();
      for (const m of mathIn(f.workedExample)) expect(() => render(m), `${f.id}: ${m}`).not.toThrow();
    }
  });
});
