import type { CalculatorDef } from '../types';
import { objectDistance } from '@/lib/calc/optics';
import { tex } from '@/lib/calc/validate';

const def: CalculatorDef = {
  id: 'working-distance',
  number: 20,
  title: 'Working distance',
  category: 'Optics',
  description: 'Object distance needed for a desired FOV with a given lens and sensor, the approximate front working distance, and a check against the lens minimum object distance (MOD).',
  formula: 'u = f\\,\\frac{1+m}{m} = f\\left(1 + \\frac{\\mathrm{FOV}}{s}\\right), \\qquad \\mathrm{WD} \\approx u - \\Delta_{pp}',
  variables: [
    { symbol: 'u', description: 'Object distance from the front principal plane', unit: 'mm' },
    { symbol: 'f', description: 'Focal length', unit: 'mm' },
    { symbol: 's', description: 'Sensor dimension along the FOV axis', unit: 'mm' },
    { symbol: 'FOV', latex: '\\mathrm{FOV}', description: 'Desired field of view on the object', unit: 'mm' },
    { symbol: 'm', description: 'Magnification s/FOV', unit: '×' },
    { symbol: 'Δ_pp', latex: '\\Delta_{pp}', description: 'Distance from the front principal plane to the lens front (lens-specific, estimate)', unit: 'mm' },
    { symbol: 'MOD', latex: '\\text{MOD}', description: 'Lens minimum object distance (datasheet)', unit: 'mm' },
  ],
  assumptions: [
    'Thin-lens model. The principal-plane offset Δ_pp is lens-specific and NOT given by the focal length; 0 means WD = u.',
    'MOD is the datasheet minimum object distance (usually measured from the lens front).',
  ],
  practicalNotes: [
    'If WD < MOD, the lens cannot focus that close without an extension ring/spacer (which also changes magnification) — or choose a shorter focal length or a macro lens.',
    'Always confirm WD with the lens vendor\'s design tool; thick-lens geometry can move the result by tens of mm.',
  ],
  inputs: [
    { key: 'f', label: 'Focal length', unit: 'mm', default: 25, min: 0, exclusiveMin: true },
    { key: 's', label: 'Sensor size (same axis)', unit: 'mm', default: 7.07, min: 0, exclusiveMin: true },
    { key: 'fov', label: 'Desired FOV', unit: 'mm', default: 15, min: 0, exclusiveMin: true },
    { key: 'pp', label: 'Principal plane → lens front', unit: 'mm', default: 0, min: 0, help: 'Estimate; 0 = ignore' },
    { key: 'mod', label: 'Lens MOD (datasheet)', unit: 'mm', default: 100, min: 0 },
  ],
  presets: [
    { name: 'FOV 15 mm, 25 mm lens, 2/3" short side', values: { f: 25, s: 7.07, fov: 15, mod: 100 } },
    { name: 'FOV 15 mm, 50 mm lens', values: { f: 50, s: 7.07, fov: 15, mod: 200 } },
    { name: 'FOV 300 mm, 12 mm lens, 8.8 mm sensor', values: { f: 12, s: 8.8, fov: 300, mod: 100 } },
  ],
  compute(v) {
    const f = v.f as number;
    const s = v.s as number;
    const fov = v.fov as number;
    const pp = v.pp as number;
    const mod = v.mod as number;
    const r = objectDistance(f, s, fov);
    const wd = r.u - pp;
    const warnings: string[] = [];
    if (mod > 0 && wd < mod) warnings.push(`Working distance ${wd.toFixed(1)} mm is below the lens MOD (${mod} mm): the lens cannot focus here without a spacer/extension ring, or choose a shorter focal length / macro lens.`);
    if (r.m > 0.25) warnings.push(`Magnification ${r.m.toFixed(3)}× — outside the design range of most standard C-mount lenses.`);
    if (wd <= 0) warnings.push('Computed working distance ≤ 0 — the principal-plane offset exceeds the object distance.');
    return {
      results: [
        { label: 'Object distance u', value: r.u, unit: 'mm', kind: 'theoretical', highlight: true, precision: 5 },
        { label: 'Approx. working distance (lens front)', value: wd, unit: 'mm', kind: 'practical', precision: 5 },
        { label: 'Pinhole estimate f·FOV/s', value: r.uPinhole, unit: 'mm', precision: 5 },
        { label: 'Magnification', value: r.m, unit: '×', precision: 4 },
        { label: 'Image distance v', value: r.v, unit: 'mm', precision: 5 },
        { label: 'Extension beyond ∞ focus', value: r.extension, unit: 'mm', precision: 4 },
        { label: 'MOD check', value: mod > 0 ? (wd >= mod ? 'OK' : 'below MOD') : 'not checked' },
      ],
      steps: [
        { label: 'Magnification', latex: `m = \\frac{${tex(s)}}{${tex(fov)}} = ${tex(r.m)}` },
        { label: 'Object distance', latex: `u = ${tex(f)} \\times \\frac{1 + ${tex(r.m)}}{${tex(r.m)}} = ${tex(r.u, 5)}\\ \\text{mm}` },
        { label: 'Working distance', latex: `\\mathrm{WD} \\approx ${tex(r.u, 5)} - ${tex(pp)} = ${tex(wd, 5)}\\ \\text{mm}` },
      ],
      warnings,
    };
  },
  relatedModules: ['m05', 'm04', 'm03'],
  references: [{ title: 'Edmund Optics — Imaging Resource Guide: Working Distance', url: 'https://www.edmundoptics.com/knowledge-center/application-notes/imaging/understanding-focal-length-and-field-of-view/', source: 'Edmund Optics' }],
};

export default def;
