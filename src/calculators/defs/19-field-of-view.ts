import type { CalculatorDef } from '../types';
import { CalcValidationError } from '../types';
import { angularFovDeg, fieldOfView, sensorSizeFromPixels } from '@/lib/calc/optics';
import { tex } from '@/lib/calc/validate';

const def: CalculatorDef = {
  id: 'field-of-view',
  number: 19,
  title: 'Field of view',
  category: 'Optics',
  description: 'Horizontal and vertical field of view on the object, plus angular FOV, from sensor size (or resolution × pixel pitch), focal length and object distance.',
  formula: '\\mathrm{FOV} = \\frac{s\\,(u - f)}{f} \\approx \\frac{s\\,u}{f}, \\qquad \\theta = 2\\arctan\\frac{s}{2v}',
  variables: [
    { symbol: 's', description: 'Sensor dimension (W·pitch or H·pitch)', unit: 'mm' },
    { symbol: 'f', description: 'Focal length', unit: 'mm' },
    { symbol: 'u', description: 'Object distance from the front principal plane ≈ working distance', unit: 'mm' },
    { symbol: 'v', description: 'Image distance v = f·u/(u − f) (= f when focused at infinity)', unit: 'mm' },
    { symbol: 'FOV', latex: '\\mathrm{FOV}', description: 'Field of view on the object', unit: 'mm' },
    { symbol: 'θ', latex: '\\theta', description: 'Full angular field of view', unit: '°' },
  ],
  assumptions: [
    'Thin-lens model; u measured from the principal plane. Distortion ignored.',
    'Sensor size = pixels × pitch (active area). Optical format names like 2/3" are NOT the diagonal in inches.',
    'Angular FOV is computed with the focused image distance v; datasheets quote it at infinity focus (v = f).',
  ],
  practicalNotes: [
    'Pinhole FOV ≈ s·u/f is the common quick formula; it overestimates the FOV at close range (m > ~0.05).',
    'Check that the lens image circle covers the sensor diagonal, or the corners will vignette.',
  ],
  inputs: [
    { key: 'source', label: 'Sensor size from', type: 'select', default: 'pixels', options: [{ value: 'pixels', label: 'Resolution × pixel pitch' }, { value: 'size', label: 'Sensor width × height (mm)' }] },
    { key: 'pxW', label: 'Width', unit: 'px', default: 2448, min: 1, integer: true },
    { key: 'pxH', label: 'Height', unit: 'px', default: 2048, min: 1, integer: true },
    { key: 'pitch', label: 'Pixel pitch', unit: 'µm', default: 3.45, min: 0, exclusiveMin: true },
    { key: 'sw', label: 'Sensor width', unit: 'mm', default: 8.45, min: 0, exclusiveMin: true },
    { key: 'sh', label: 'Sensor height', unit: 'mm', default: 7.07, min: 0, exclusiveMin: true },
    { key: 'f', label: 'Focal length', unit: 'mm', default: 25, min: 0, exclusiveMin: true },
    { key: 'u', label: 'Object distance', unit: 'mm', default: 300, min: 0, exclusiveMin: true },
  ],
  presets: [
    { name: '5 MP 3.45 µm, 25 mm @ 300 mm', values: { source: 'pixels', pxW: 2448, pxH: 2048, pitch: 3.45, f: 25, u: 300 } },
    { name: '1600 × 720, 2.9 µm, 8 mm @ 500 mm', values: { source: 'pixels', pxW: 1600, pxH: 720, pitch: 2.9, f: 8, u: 500 } },
    { name: '2/3" (8.8 × 6.6 mm), 16 mm @ 400 mm', values: { source: 'size', sw: 8.8, sh: 6.6, f: 16, u: 400 } },
    { name: '15 × 15 mm FOV check: 50 mm @ 156 mm', description: 'Approximately the 15 mm short-axis FOV case study with a 50 mm lens.', values: { source: 'pixels', pxW: 2448, pxH: 2048, pitch: 3.45, f: 50, u: 156 } },
  ],
  compute(v) {
    const f = v.f as number;
    const u = v.u as number;
    if (!(u > f)) throw new CalcValidationError('Object distance must be greater than the focal length (no real image otherwise)', 'u');
    const sw = v.source === 'pixels' ? sensorSizeFromPixels(v.pxW as number, v.pitch as number) : (v.sw as number);
    const sh = v.source === 'pixels' ? sensorSizeFromPixels(v.pxH as number, v.pitch as number) : (v.sh as number);
    const sd = Math.hypot(sw, sh);
    const H = fieldOfView(sw, f, u);
    const V = fieldOfView(sh, f, u);
    const D = fieldOfView(sd, f, u);
    const angH = angularFovDeg(sw, H.v);
    const angV = angularFovDeg(sh, H.v);
    const angD = angularFovDeg(sd, H.v);
    const warnings: string[] = [];
    if (H.m > 0.1) warnings.push(`Magnification ${H.m.toFixed(3)}×: close-range imaging — the pinhole value is ${(((H.fovPinhole - H.fov) / H.fov) * 100).toFixed(1)} % off; check the lens minimum object distance.`);
    return {
      results: [
        { label: 'FOV horizontal', value: H.fov, unit: 'mm', kind: 'theoretical', highlight: true, precision: 5 },
        { label: 'FOV vertical', value: V.fov, unit: 'mm', kind: 'theoretical', highlight: true, precision: 5 },
        { label: 'FOV diagonal', value: D.fov, unit: 'mm', precision: 5 },
        { label: 'FOV horizontal (pinhole approx.)', value: H.fovPinhole, unit: 'mm', kind: 'practical', precision: 5 },
        { label: 'Angular FOV H', value: angH, unit: '°', precision: 4 },
        { label: 'Angular FOV V', value: angV, unit: '°', precision: 4 },
        { label: 'Angular FOV diagonal', value: angD, unit: '°', precision: 4 },
        { label: 'Magnification', value: H.m, unit: '×', precision: 4 },
        { label: 'Sensor size', value: `${sw.toFixed(3)} × ${sh.toFixed(3)} mm (⌀ ${sd.toFixed(2)} mm)` },
        ...(v.source === 'pixels' ? [{ label: 'Object pixel size (H)', value: (H.fov / (v.pxW as number)) * 1000, unit: 'µm/px', precision: 4 }] : []),
      ],
      steps: [
        ...(v.source === 'pixels' ? [{ label: 'Sensor size', latex: `s_W = ${tex(v.pxW as number)} \\times ${tex(v.pitch as number)}\\,\\mu\\text{m} = ${tex(sw)}\\ \\text{mm},\\quad s_H = ${tex(sh)}\\ \\text{mm}` }] : []),
        { label: 'Magnification', latex: `m = \\frac{f}{u - f} = \\frac{${tex(f)}}{${tex(u)} - ${tex(f)}} = ${tex(H.m)}` },
        { label: 'FOV', latex: `\\mathrm{FOV}_H = \\frac{${tex(sw)}}{${tex(H.m)}} = ${tex(H.fov, 5)}\\ \\text{mm},\\quad \\mathrm{FOV}_V = ${tex(V.fov, 5)}\\ \\text{mm}` },
        { label: 'Image distance', latex: `v = \\frac{f u}{u - f} = ${tex(H.v)}\\ \\text{mm}` },
        { label: 'Angular FOV', latex: `\\theta_H = 2 \\arctan\\frac{${tex(sw)}}{2 \\times ${tex(H.v)}} = ${tex(angH, 4)}^\\circ` },
      ],
      warnings,
    };
  },
  relatedModules: ['m05', 'm03', 'm04'],
  references: [{ title: 'Edmund Optics — Understanding Focal Length and Field of View', url: 'https://www.edmundoptics.com/knowledge-center/application-notes/imaging/understanding-focal-length-and-field-of-view/', source: 'Edmund Optics' }],
};

export default def;
