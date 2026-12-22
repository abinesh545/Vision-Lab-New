import type { CalculatorDef } from '../types';
import { mpToResolution, resolutionToMp } from '@/lib/calc/resolution';
import { ASPECT_OPTIONS, parseAspect } from '@/lib/calc/common';
import { tex } from '@/lib/calc/validate';
import { sig } from '@/lib/units';

const def: CalculatorDef = {
  id: 'resolution-to-mp',
  number: 1,
  title: 'Resolution ↔ megapixels',
  category: 'Image size',
  description: 'Convert a sensor or image resolution W × H into pixel count and megapixels, or find the W × H that gives a target megapixel count at a given aspect ratio.',
  formula: 'N = W \\cdot H, \\qquad \\text{MP} = \\frac{W \\cdot H}{10^{6}}',
  modeFormulas: {
    forward: 'N = W \\cdot H, \\qquad \\text{MP} = \\frac{W \\cdot H}{10^{6}}',
    reverse: 'W = \\sqrt{\\text{MP} \\cdot 10^{6} \\cdot \\tfrac{a}{b}}, \\qquad H = W \\cdot \\tfrac{b}{a}',
  },
  variables: [
    { symbol: 'W', description: 'Image width (active pixels per row)', unit: 'px' },
    { symbol: 'H', description: 'Image height (rows)', unit: 'px' },
    { symbol: 'N', description: 'Total pixel count', unit: 'px' },
    { symbol: 'MP', latex: '\\text{MP}', description: 'Megapixels (1 MP = 10⁶ px, decimal)', unit: 'MP' },
    { symbol: 'a:b', latex: 'a{:}b', description: 'Aspect ratio width : height', unit: '–' },
  ],
  assumptions: [
    '1 MP = 1 000 000 pixels (decimal). Sensor datasheets sometimes round, e.g. 2448 × 2048 = 5.01 MP is sold as "5 MP".',
    'A "pixel" is one photosite / one output pixel position; colour channels are not counted (see Pixel & sample count).',
    'Reverse mode: real sensors rarely have an exact aspect ratio; the rounded resolution is a suggestion, not a real sensor format.',
  ],
  practicalNotes: [
    'The theoretical result counts active pixels only. Sensors also have optical-black and dummy rows/columns that are read out but not delivered in the image.',
    'Cameras usually require ROI width/height to be multiples of an increment (often 4, 8, 16 or 32 px) — use the rounding multiple in reverse mode.',
  ],
  modes: [
    { id: 'forward', label: 'W × H → MP' },
    { id: 'reverse', label: 'MP + aspect → W × H' },
  ],
  inputs: [
    { key: 'width', label: 'Width', unit: 'px', default: 1000, min: 1, integer: true, modes: ['forward'] },
    { key: 'height', label: 'Height', unit: 'px', default: 1000, min: 1, integer: true, modes: ['forward'] },
    { key: 'mp', label: 'Megapixels', unit: 'MP', default: 5, min: 0, exclusiveMin: true, modes: ['reverse'] },
    { key: 'aspect', label: 'Aspect ratio', type: 'select', default: '4:3', options: ASPECT_OPTIONS, modes: ['reverse'] },
    { key: 'multiple', label: 'Round W/H to multiple of', unit: 'px', default: 1, min: 1, integer: true, modes: ['reverse'], help: '1 = nearest pixel; many cameras need 8 or 16' },
  ],
  presets: [
    { name: '1000 × 1000', mode: 'forward', values: { width: 1000, height: 1000 } },
    { name: '1600 × 720', mode: 'forward', values: { width: 1600, height: 720 } },
    { name: '1000 × 444', mode: 'forward', description: 'Case-study JPEG image (64.1 KB).', values: { width: 1000, height: 444 } },
    { name: '2448 × 2048 ("5 MP")', mode: 'forward', values: { width: 2448, height: 2048 } },
    { name: '20 MP at 3:2', mode: 'reverse', values: { mp: 20, aspect: '3:2', multiple: 8 } },
    { name: '5 MP at 4:3', mode: 'reverse', values: { mp: 5, aspect: '4:3', multiple: 16 } },
  ],
  compute(v, mode) {
    if (mode === 'reverse') {
      const { a, b } = parseAspect(v.aspect as string);
      const r = mpToResolution(v.mp as number, a, b, v.multiple as number);
      const warnings: string[] = [];
      if (Math.abs(r.actualMegapixels / (v.mp as number) - 1) > 0.02) warnings.push('Rounding changed the pixel count by more than 2 %. Use a smaller rounding multiple or adjust one dimension.');
      return {
        results: [
          { label: 'Width (rounded)', value: r.width, unit: 'px', kind: 'practical', highlight: true, precision: 12 },
          { label: 'Height (rounded)', value: r.height, unit: 'px', kind: 'practical', highlight: true, precision: 12 },
          { label: 'Exact width', value: r.widthExact, unit: 'px', kind: 'theoretical' },
          { label: 'Exact height', value: r.heightExact, unit: 'px', kind: 'theoretical' },
          { label: 'Megapixels of rounded size', value: r.actualMegapixels, unit: 'MP' },
        ],
        steps: [
          { label: 'Pixel count', latex: `N = ${tex(v.mp as number)} \\times 10^{6} = ${tex((v.mp as number) * 1e6)}\\ \\text{px}` },
          { label: 'Width', latex: `W = \\sqrt{${tex((v.mp as number) * 1e6)} \\cdot \\tfrac{${a}}{${b}}} = ${tex(r.widthExact)}\\ \\text{px}` },
          { label: 'Height', latex: `H = ${tex(r.widthExact)} \\cdot \\tfrac{${b}}{${a}} = ${tex(r.heightExact)}\\ \\text{px}` },
          { label: 'Rounded', latex: `${r.width} \\times ${r.height} = ${tex(r.width * r.height)}\\ \\text{px} = ${tex(r.actualMegapixels)}\\ \\text{MP}` },
        ],
        warnings,
      };
    }
    const w = v.width as number;
    const h = v.height as number;
    const r = resolutionToMp(w, h);
    return {
      results: [
        { label: 'Megapixels', value: r.megapixels, unit: 'MP', kind: 'theoretical', highlight: true },
        { label: 'Pixel count', value: r.pixels, unit: 'px', precision: 15 },
        { label: 'Aspect ratio W/H', value: r.aspect, precision: 5 },
      ],
      steps: [
        { label: 'Pixel count', latex: `N = ${tex(w)} \\times ${tex(h)} = ${tex(r.pixels, 15)}\\ \\text{px}` },
        { label: 'Megapixels', latex: `\\text{MP} = \\frac{${tex(r.pixels, 15)}}{10^{6}} = ${tex(r.megapixels)}\\ \\text{MP}` },
        { label: 'Aspect', value: `${sig(r.aspect, 5)} : 1` },
      ],
    };
  },
  relatedModules: ['m13', 'm06'],
  references: [{ title: 'EMVA 1288 Standard for Characterization of Image Sensors and Cameras', url: 'https://www.emva.org/standards-technology/emva-1288/', source: 'EMVA' }],
};

export default def;
