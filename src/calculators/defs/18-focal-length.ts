import type { CalculatorDef } from '../types';
import { CalcValidationError } from '../types';
import { fieldOfView, focalLength, objectDistance } from '@/lib/calc/optics';
import { tex } from '@/lib/calc/validate';

const OPTICS_REFS = [
  { title: 'Understanding Focal Length and Field of View', url: 'https://www.edmundoptics.com/knowledge-center/application-notes/imaging/understanding-focal-length-and-field-of-view/', source: 'Edmund Optics' },
  { title: 'E. Hecht, Optics (5th ed.), ch. 5 — thin lenses', source: 'Pearson' },
];

const def: CalculatorDef = {
  id: 'focal-length',
  number: 18,
  title: 'Focal length',
  category: 'Optics',
  description: 'Lens focal length needed to image a given field of view onto a sensor at a given object distance — thin-lens exact form and the common pinhole approximation. Reverse modes solve for distance or FOV.',
  formula: 'f = \\frac{u\\,m}{1+m} = \\frac{u\\,s}{\\mathrm{FOV}+s}, \\qquad m = \\frac{s}{\\mathrm{FOV}}',
  modeFormulas: {
    distance: 'u = \\frac{f\\,(1+m)}{m} = f\\,\\frac{\\mathrm{FOV}+s}{s}',
    fov: '\\mathrm{FOV} = \\frac{s}{m} = \\frac{s\\,(u-f)}{f}',
  },
  variables: [
    { symbol: 'f', description: 'Effective focal length', unit: 'mm' },
    { symbol: 'u', description: 'Object distance (object to front principal plane) ≈ working distance', unit: 'mm' },
    { symbol: 's', description: 'Sensor dimension along the axis of interest', unit: 'mm' },
    { symbol: 'FOV', latex: '\\mathrm{FOV}', description: 'Field of view on the object along the same axis', unit: 'mm' },
    { symbol: 'm', description: 'Optical (primary) magnification s/FOV', unit: '—' },
  ],
  assumptions: [
    'Paraxial thin-lens model: 1/f = 1/u + 1/v. Real lenses are thick; u is measured from the front principal plane, not the lens barrel.',
    'Sensor size and FOV are measured along the same axis (use the short axis to guarantee coverage of a square FOV).',
    'Lens distortion and focus breathing are ignored.',
    'The pinhole approximation f ≈ u·s/FOV is only valid when FOV ≫ s (m ≪ 1); it overestimates f at close range.',
  ],
  practicalNotes: [
    'The thin-lens value is theoretical. Choose the nearest standard focal length (8, 12, 16, 25, 35, 50, 75 mm …) and recompute the actual FOV and distance with it.',
    'Datasheet "working distance" is usually measured from the front of the lens or mount; the difference from the principal plane can be 10–30 mm on C-mount lenses.',
    'At magnifications above ~0.25 consider a macro or telecentric lens; standard C-mount lenses are designed for far focus and may need extension rings.',
  ],
  modes: [
    { id: 'focal', label: 'Focal length', description: 'Given distance, sensor and FOV' },
    { id: 'distance', label: 'Object distance', description: 'Given focal length, sensor and FOV' },
    { id: 'fov', label: 'Field of view', description: 'Given focal length, sensor and distance' },
  ],
  inputs: [
    { key: 'u', label: 'Object (working) distance', unit: 'mm', default: 200, min: 0, exclusiveMin: true, modes: ['focal', 'fov'] },
    { key: 'f', label: 'Focal length', unit: 'mm', default: 25, min: 0, exclusiveMin: true, modes: ['distance', 'fov'] },
    { key: 's', label: 'Sensor size (same axis)', unit: 'mm', default: 7.07, min: 0, exclusiveMin: true, help: 'e.g. 2448×2048 × 3.45 µm → 8.45 × 7.07 mm' },
    { key: 'fov', label: 'Field of view', unit: 'mm', default: 15, min: 0, exclusiveMin: true, modes: ['focal', 'distance'] },
  ],
  presets: [
    { name: 'FOV 15 mm @ 200 mm, 5 MP 2/3"', description: '2448×2048 × 3.45 µm sensor: short side 7.07 mm imaged onto a 15 × 15 mm FOV.', mode: 'focal', values: { u: 200, s: 7.07, fov: 15 } },
    { name: 'Conveyor 100 mm FOV @ 500 mm', description: '2/3" sensor width 8.8 mm.', mode: 'focal', values: { u: 500, s: 8.8, fov: 100 } },
    { name: '25 mm lens → distance for 15 mm FOV', mode: 'distance', values: { f: 25, s: 7.07, fov: 15 } },
    { name: '16 mm lens at 300 mm → FOV', mode: 'fov', values: { f: 16, s: 8.8, u: 300 } },
  ],
  compute(v, mode) {
    const s = v.s as number;
    const warnings: string[] = [];
    if (mode === 'distance') {
      const f = v.f as number;
      const fov = v.fov as number;
      const r = objectDistance(f, s, fov);
      if (r.m > 0.25) warnings.push(`Magnification ${r.m.toFixed(3)}× is high — a standard lens will need extension; consider a macro/telecentric lens.`);
      return {
        results: [
          { label: 'Object distance u', value: r.u, unit: 'mm', kind: 'theoretical', highlight: true },
          { label: 'Image distance v', value: r.v, unit: 'mm', kind: 'theoretical' },
          { label: 'Magnification m', value: r.m, unit: '×' },
          { label: 'Pinhole estimate f·FOV/s', value: r.uPinhole, unit: 'mm', kind: 'practical' },
          { label: 'Extension beyond ∞ focus', value: r.extension, unit: 'mm' },
        ],
        steps: [
          { label: 'Magnification', latex: `m = \\frac{${tex(s)}}{${tex(fov)}} = ${tex(r.m)}` },
          { label: 'Object distance', latex: `u = \\frac{${tex(f)}\\,(1+${tex(r.m)})}{${tex(r.m)}} = ${tex(r.u)}\\ \\text{mm}` },
          { label: 'Image distance', latex: `v = f(1+m) = ${tex(r.v)}\\ \\text{mm}` },
        ],
        warnings,
      };
    }
    if (mode === 'fov') {
      const f = v.f as number;
      const u = v.u as number;
      if (!(u > f)) throw new CalcValidationError('Object distance must be greater than the focal length (no real image otherwise).', 'u');
      const r = fieldOfView(s, f, u);
      return {
        results: [
          { label: 'Field of view', value: r.fov, unit: 'mm', kind: 'theoretical', highlight: true },
          { label: 'Pinhole estimate s·u/f', value: r.fovPinhole, unit: 'mm', kind: 'practical' },
          { label: 'Magnification m', value: r.m, unit: '×' },
          { label: 'Image distance v', value: r.v, unit: 'mm' },
        ],
        steps: [
          { label: 'Magnification', latex: `m = \\frac{f}{u-f} = \\frac{${tex(f)}}{${tex(u)}-${tex(f)}} = ${tex(r.m)}` },
          { label: 'Field of view', latex: `\\mathrm{FOV} = \\frac{s}{m} = \\frac{${tex(s)}}{${tex(r.m)}} = ${tex(r.fov)}\\ \\text{mm}` },
        ],
        warnings,
      };
    }
    const u = v.u as number;
    const fov = v.fov as number;
    const r = focalLength(u, s, fov);
    const errPct = ((r.fPinhole - r.f) / r.f) * 100;
    if (errPct > 5) warnings.push(`The pinhole approximation overestimates f by ${errPct.toFixed(1)} % here — use the thin-lens value at this magnification.`);
    if (r.m > 0.25) warnings.push(`Magnification ${r.m.toFixed(3)}× — check the lens minimum object distance (MOD) and consider macro/telecentric optics.`);
    if (r.f < 4) warnings.push('Very short focal length: expect strong distortion and vignetting; check the lens image circle covers the sensor.');
    return {
      results: [
        { label: 'Focal length (thin lens)', value: r.f, unit: 'mm', kind: 'theoretical', highlight: true },
        { label: 'Focal length (pinhole approx.)', value: r.fPinhole, unit: 'mm', kind: 'practical' },
        { label: 'Magnification m', value: r.m, unit: '×' },
        { label: 'Image distance v', value: r.v, unit: 'mm' },
      ],
      steps: [
        { label: 'Magnification', latex: `m = \\frac{s}{\\mathrm{FOV}} = \\frac{${tex(s)}}{${tex(fov)}} = ${tex(r.m)}` },
        { label: 'Thin-lens focal length', latex: `f = \\frac{u\\,m}{1+m} = \\frac{${tex(u)} \\times ${tex(r.m)}}{1 + ${tex(r.m)}} = ${tex(r.f)}\\ \\text{mm}` },
        { label: 'Pinhole approximation', latex: `f \\approx \\frac{u\\,s}{\\mathrm{FOV}} = \\frac{${tex(u)} \\times ${tex(s)}}{${tex(fov)}} = ${tex(r.fPinhole)}\\ \\text{mm}` },
      ],
      warnings,
    };
  },
  relatedModules: ['m03', 'm04', 'm05'],
  references: OPTICS_REFS,
};

export default def;
