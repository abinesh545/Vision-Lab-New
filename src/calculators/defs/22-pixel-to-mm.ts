import type { CalculatorDef } from '../types';
import { fovFromScale, pixelScale, pixelsForScale } from '@/lib/calc/measurement';
import { tex } from '@/lib/calc/validate';

const def: CalculatorDef = {
  id: 'pixel-to-mm',
  number: 22,
  title: 'Pixel ↔ mm scale',
  category: 'Measurement',
  description: 'Object-space sampling distance (mm/px, µm/px, px/mm) from FOV and pixel count — or the pixels or FOV needed for a target scale.',
  formula: 'k = \\frac{\\mathrm{FOV}}{N_{px}}\\ \\text{mm/px}, \\qquad \\frac{1}{k}\\ \\text{px/mm}',
  modeFormulas: {
    scale: 'k = \\frac{\\mathrm{FOV}}{N_{px}}',
    pixels: 'N_{px} = \\left\\lceil \\frac{\\mathrm{FOV}}{k} \\right\\rceil',
    fov: '\\mathrm{FOV} = k \\cdot N_{px}',
  },
  variables: [
    { symbol: 'k', description: 'Object-space pixel size (sampling distance)', unit: 'mm/px' },
    { symbol: 'FOV', latex: '\\mathrm{FOV}', description: 'Field of view along the axis', unit: 'mm' },
    { symbol: 'N_px', latex: 'N_{px}', description: 'Pixels along the same axis', unit: 'px' },
  ],
  assumptions: [
    'Uniform scale across the image: no perspective, distortion or tilt (apply calibration for real measurements).',
    'The FOV is the object field actually imaged on the N pixels (not the lens datasheet FOV).',
  ],
  practicalNotes: [
    'mm/px is a SAMPLING figure, not measurement accuracy. Accuracy also depends on optics (MTF), edge contrast, calibration and sub-pixel algorithms — see Spatial sampling and Uncertainty budget.',
  ],
  modes: [
    { id: 'scale', label: 'FOV & pixels → scale' },
    { id: 'pixels', label: 'Scale → pixels needed' },
    { id: 'fov', label: 'Scale → FOV' },
  ],
  inputs: [
    { key: 'fov', label: 'Field of view', unit: 'mm', default: 15, min: 0, exclusiveMin: true, modes: ['scale', 'pixels'] },
    { key: 'px', label: 'Pixels along axis', unit: 'px', default: 2048, min: 1, integer: true, modes: ['scale', 'fov'] },
    { key: 'k', label: 'Target scale', unit: 'µm/px', default: 7.5, min: 0, exclusiveMin: true, modes: ['pixels', 'fov'] },
  ],
  presets: [
    { name: 'FOV 15 mm on 2048 px', mode: 'scale', values: { fov: 15, px: 2048 } },
    { name: 'FOV 15 mm on 1000 px', mode: 'scale', values: { fov: 15, px: 1000 } },
    { name: '15 mm at 5 µm/px → pixels', mode: 'pixels', values: { fov: 15, k: 5 } },
    { name: '1600 px at 100 µm/px → FOV', mode: 'fov', values: { px: 1600, k: 100 } },
  ],
  compute(v, mode) {
    if (mode === 'pixels') {
      const fov = v.fov as number;
      const k = (v.k as number) / 1000;
      const r = pixelsForScale(fov, k);
      return {
        results: [
          { label: 'Pixels required', value: r.required, unit: 'px', kind: 'theoretical', highlight: true, precision: 12 },
          { label: 'Exact', value: r.exact, unit: 'px', precision: 8 },
          { label: 'Megapixels (square FOV)', value: (r.required * r.required) / 1e6, unit: 'MP', precision: 4 },
        ],
        steps: [{ label: 'Pixels', latex: `N = \\left\\lceil \\frac{${tex(fov)}}{${tex(k)}} \\right\\rceil = \\lceil ${tex(r.exact, 8)} \\rceil = ${r.required}` }],
      };
    }
    if (mode === 'fov') {
      const k = (v.k as number) / 1000;
      const fov = fovFromScale(k, v.px as number);
      return {
        results: [{ label: 'Field of view', value: fov, unit: 'mm', kind: 'theoretical', highlight: true, precision: 6 }],
        steps: [{ label: 'FOV', latex: `\\mathrm{FOV} = ${tex(k)} \\times ${tex(v.px as number)} = ${tex(fov)}\\ \\text{mm}` }],
      };
    }
    const fov = v.fov as number;
    const px = v.px as number;
    const r = pixelScale(fov, px);
    return {
      results: [
        { label: 'Scale', value: r.mmPerPx, unit: 'mm/px', kind: 'theoretical', highlight: true, precision: 5 },
        { label: 'Scale (µm)', value: r.umPerPx, unit: 'µm/px', precision: 5 },
        { label: 'Resolution', value: r.pxPerMm, unit: 'px/mm', precision: 5 },
        { label: 'Nyquist-limited feature (2 px)', value: 2 * r.mmPerPx, unit: 'mm', kind: 'practical', precision: 4 },
      ],
      steps: [
        { label: 'mm per pixel', latex: `k = \\frac{${tex(fov)}}{${tex(px)}} = ${tex(r.mmPerPx, 5)}\\ \\text{mm/px} = ${tex(r.umPerPx, 5)}\\ \\mu\\text{m/px}` },
        { label: 'Pixels per mm', latex: `1/k = ${tex(r.pxPerMm, 5)}\\ \\text{px/mm}` },
      ],
    };
  },
  relatedModules: ['m05', 'm24', 'm13'],
  references: [{ title: 'Edmund Optics — Resolution (imaging resource guide)', url: 'https://www.edmundoptics.com/knowledge-center/application-notes/imaging/resolution/', source: 'Edmund Optics' }],
};

export default def;
