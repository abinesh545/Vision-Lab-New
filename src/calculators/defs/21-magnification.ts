import type { CalculatorDef, CalcStep } from '../types';
import { CalcValidationError } from '../types';
import { conjugatesFromFM, conjugatesFromFU, conjugatesFromUV, magnificationFromSizes, type Conjugates } from '@/lib/calc/optics';
import { tex } from '@/lib/calc/validate';

const def: CalculatorDef = {
  id: 'magnification',
  number: 21,
  title: 'Magnification & conjugates',
  category: 'Optics',
  description: 'Primary (optical) magnification from sensor size and FOV, or from thin-lens conjugate distances — and the complete set f, u, v, m.',
  formula: 'm = \\frac{s}{\\mathrm{FOV}} = \\frac{v}{u}, \\qquad \\frac{1}{f} = \\frac{1}{u} + \\frac{1}{v}',
  modeFormulas: {
    sizes: 'm = \\frac{s}{\\mathrm{FOV}}, \\quad u = \\frac{f(1+m)}{m}, \\quad v = f(1+m)',
    fu: 'v = \\frac{f u}{u - f}, \\qquad m = \\frac{f}{u - f}',
    uv: 'm = \\frac{v}{u}, \\qquad f = \\frac{u v}{u + v}',
  },
  variables: [
    { symbol: 'm', description: 'Primary magnification (image size / object size)', unit: '×' },
    { symbol: 's', description: 'Sensor dimension', unit: 'mm' },
    { symbol: 'FOV', latex: '\\mathrm{FOV}', description: 'Object field along the same axis', unit: 'mm' },
    { symbol: 'u', description: 'Object distance (front principal plane)', unit: 'mm' },
    { symbol: 'v', description: 'Image distance (rear principal plane)', unit: 'mm' },
    { symbol: 'f', description: 'Focal length', unit: 'mm' },
  ],
  assumptions: [
    'Paraxial thin lens in air; magnitudes only (image inversion ignored).',
    'Primary magnification excludes any digital zoom/scaling or display magnification.',
  ],
  practicalNotes: [
    'Telecentric lenses have a fixed magnification independent of distance (within the telecentric depth); the conjugate relations here do not apply to them.',
  ],
  modes: [
    { id: 'sizes', label: 'Sensor & FOV → m' },
    { id: 'fu', label: 'f & u → m, v' },
    { id: 'uv', label: 'u & v → m, f' },
  ],
  inputs: [
    { key: 's', label: 'Sensor size', unit: 'mm', default: 7.07, min: 0, exclusiveMin: true, modes: ['sizes'] },
    { key: 'fov', label: 'FOV', unit: 'mm', default: 15, min: 0, exclusiveMin: true, modes: ['sizes'] },
    { key: 'f', label: 'Focal length', unit: 'mm', default: 25, min: 0, exclusiveMin: true, modes: ['sizes', 'fu'] },
    { key: 'u', label: 'Object distance u', unit: 'mm', default: 200, min: 0, exclusiveMin: true, modes: ['fu', 'uv'] },
    { key: 'v', label: 'Image distance v', unit: 'mm', default: 28.57, min: 0, exclusiveMin: true, modes: ['uv'] },
  ],
  presets: [
    { name: '7.07 mm sensor → 15 mm FOV, 25 mm lens', mode: 'sizes', values: { s: 7.07, fov: 15, f: 25 } },
    { name: '25 mm lens at 200 mm', mode: 'fu', values: { f: 25, u: 200 } },
    { name: '1:1 macro (u = v = 100 mm)', mode: 'uv', values: { u: 100, v: 100 } },
  ],
  compute(v, mode) {
    let c: Conjugates;
    const steps: CalcStep[] = [];
    if (mode === 'fu') {
      const f = v.f as number;
      const u = v.u as number;
      if (!(u > f)) throw new CalcValidationError('Object distance must exceed the focal length for a real image', 'u');
      c = conjugatesFromFU(f, u);
      steps.push(
        { label: 'Image distance', latex: `v = \\frac{${tex(f)} \\times ${tex(u)}}{${tex(u)} - ${tex(f)}} = ${tex(c.v)}\\ \\text{mm}` },
        { label: 'Magnification', latex: `m = \\frac{v}{u} = \\frac{${tex(c.v)}}{${tex(u)}} = ${tex(c.m)}` },
      );
    } else if (mode === 'uv') {
      c = conjugatesFromUV(v.u as number, v.v as number);
      steps.push(
        { label: 'Magnification', latex: `m = \\frac{${tex(v.v as number)}}{${tex(v.u as number)}} = ${tex(c.m)}` },
        { label: 'Focal length', latex: `f = \\frac{${tex(v.u as number)} \\times ${tex(v.v as number)}}{${tex(v.u as number)} + ${tex(v.v as number)}} = ${tex(c.f)}\\ \\text{mm}` },
      );
    } else {
      const m = magnificationFromSizes(v.s as number, v.fov as number);
      c = conjugatesFromFM(v.f as number, m);
      steps.push(
        { label: 'Magnification', latex: `m = \\frac{${tex(v.s as number)}}{${tex(v.fov as number)}} = ${tex(m)}` },
        { label: 'Conjugates', latex: `u = \\frac{${tex(c.f)}(1 + ${tex(m)})}{${tex(m)}} = ${tex(c.u)},\\quad v = ${tex(c.f)}(1 + ${tex(m)}) = ${tex(c.v)}\\ \\text{mm}` },
      );
    }
    const warnings: string[] = [];
    if (c.m > 1) warnings.push('m > 1: the image is larger than the object (macro / microscopy regime).');
    return {
      results: [
        { label: 'Magnification m', value: c.m, unit: '×', kind: 'theoretical', highlight: true, precision: 5 },
        { label: 'Reproduction ratio', value: c.m >= 1 ? `${c.m.toFixed(3)} : 1` : `1 : ${(1 / c.m).toFixed(3)}` },
        { label: 'Focal length f', value: c.f, unit: 'mm', precision: 5 },
        { label: 'Object distance u', value: c.u, unit: 'mm', precision: 5 },
        { label: 'Image distance v', value: c.v, unit: 'mm', precision: 5 },
        { label: 'Total track u + v', value: c.u + c.v, unit: 'mm', kind: 'theoretical', precision: 5 },
      ],
      steps,
      warnings,
    };
  },
  relatedModules: ['m03', 'm05'],
  references: [{ title: 'E. Hecht, Optics (5th ed.), ch. 5 — thin lenses', source: 'Pearson' }],
};

export default def;
