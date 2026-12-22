import { beforeAll, describe, expect, it } from 'vitest';
import { MODULES, chapterSections, loadModuleBody } from './registry';
import { MODULE_INDEX } from './domains';
import { extractSections } from './markdown';
import { CALCULATORS } from '@/calculators/registry';
import { SIMULATIONS } from '@/simulations/registry';

const diagrams = import.meta.glob('./diagrams/*.tsx');
const diagramNames = new Set(Object.keys(diagrams).map((p) => p.replace('./diagrams/', '').replace('.tsx', '')));
const calcIds = new Set(CALCULATORS.map((c) => c.id));
const simIds = new Set(SIMULATIONS.map((s) => s.id));
const slugs = new Map(MODULES.map((m) => [m.slug, m]));
const bodies = new Map<string, string>();
const body = (id: string) => bodies.get(id) ?? '';

beforeAll(async () => {
  for (const m of MODULES) bodies.set(m.id, await loadModuleBody(m.id));
});

/**
 * Integrity checks for all authored modules. Each module must be internally
 * consistent and every widget / internal link must resolve.
 */
describe.each(MODULES.map((m) => [m.id, m] as const))('module %s', (_id, m) => {
  it('matches the canonical module index', () => {
    const idx = MODULE_INDEX.find((x) => x.id === m.id);
    expect(idx, `${m.id} not in MODULE_INDEX`).toBeDefined();
    expect(m.slug).toBe(idx!.slug);
    expect(m.domain).toBe(idx!.domain);
    expect(m.number).toBe(Number(m.id.slice(1)));
  });

  it('build-time section outline matches the runtime markdown', () => {
    expect(m.sections).toEqual(extractSections(body(m.id)));
  });

  it('has substantive content and the required closing sections', () => {
    expect(body(m.id).length).toBeGreaterThan(8000);
    const h2 = chapterSections(m).map((s) => s.title.toLowerCase());
    expect(h2.length).toBeGreaterThanOrEqual(5);
    expect(h2).toContain('summary');
    expect(h2).toContain('revision questions');
    expect(/^# /m.test(body(m.id).replace(/```[\s\S]*?```/g, ''))).toBe(false);
  });

  it('has valid learning material', () => {
    expect(m.quiz.length).toBeGreaterThanOrEqual(8);
    expect(m.flashcards.length).toBeGreaterThanOrEqual(10);
    expect(m.exercises.length).toBeGreaterThanOrEqual(2);
    for (const q of m.quiz) {
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(q.options.length);
      expect(q.explanation.length).toBeGreaterThan(10);
    }
    for (const e of m.exercises) expect(e.solution.length).toBeGreaterThan(40);
    expect(m.references.length).toBeGreaterThanOrEqual(2);
  });

  it('uses unique, module-prefixed ids', () => {
    const ids = [...m.quiz, ...m.flashcards, ...m.exercises].map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id.startsWith(`${m.id}-`)).toBe(true);
  });

  it('references existing modules, calculators and simulations', () => {
    for (const p of [...m.prerequisites, ...m.related]) expect(MODULE_INDEX.some((x) => x.id === p), p).toBe(true);
    for (const c of m.calculators) expect(calcIds.has(c), `calculator ${c}`).toBe(true);
    for (const s of m.simulations) expect(simIds.has(s), `simulation ${s}`).toBe(true);
    for (const f of m.keyFormulas) if (f.calcId) expect(calcIds.has(f.calcId), `calculator ${f.calcId}`).toBe(true);
  });

  it('embeds only existing widgets', () => {
    for (const match of body(m.id).matchAll(/```widget\s*\n([^\n]+)\n```/g)) {
      const [kind, id] = match[1].trim().split(/\s+/)[0].split(':');
      if (kind === 'calc') expect(calcIds.has(id), `calc:${id}`).toBe(true);
      else if (kind === 'sim') expect(simIds.has(id), `sim:${id}`).toBe(true);
      else if (kind === 'diagram') expect(diagramNames.has(id), `diagram:${id}`).toBe(true);
      else throw new Error(`Unknown widget kind ${kind}`);
    }
  });

  it('has internal links that resolve', () => {
    const text = body(m.id).replace(/```[\s\S]*?```/g, '');
    for (const match of text.matchAll(/\]\((\/[^)\s]*)\)/g)) {
      const url = match[1];
      const [path, query] = url.split('?');
      const parts = path.split('/').filter(Boolean);
      if (parts[0] === 'learn' && parts[1]) {
        const target = slugs.get(parts[1]);
        expect(target, `link ${url}`).toBeDefined();
        const s = new URLSearchParams(query).get('s');
        if (s && target) expect(target.sections.some((x) => x.id === s), `section ${url}`).toBe(true);
      } else if (parts[0] === 'calculators' && parts[1]) expect(calcIds.has(parts[1]), `link ${url}`).toBe(true);
      else if (parts[0] === 'simulations' && parts[1]) expect(simIds.has(parts[1]), `link ${url}`).toBe(true);
    }
  });

  it('keeps math and links out of headings', () => {
    for (const s of m.sections) expect(/[$\\[\]]/.test(s.title), `heading "${s.title}"`).toBe(false);
  });
});

describe('module collection', () => {
  it('has no duplicate ids or slugs', () => {
    expect(new Set(MODULES.map((m) => m.id)).size).toBe(MODULES.length);
    expect(new Set(MODULES.map((m) => m.slug)).size).toBe(MODULES.length);
  });
});
