import type { CalculatorDef } from '../types';
import { otherDimension, sampleCount } from '@/lib/calc/resolution';
import { tex } from '@/lib/calc/validate';

const def: CalculatorDef = {
  id: 'pixel-count',
  number: 4,
  title: 'Pixel & sample count',
  category: 'Image size',
  description: 'Number of pixels and of stored samples (pixels × channels) for an image, or the missing dimension from a known count.',
  formula: 'N_{px} = W \\cdot H, \\qquad N_{s} = W \\cdot H \\cdot C',
  modeFormulas: {
    forward: 'N_{px} = W \\cdot H, \\qquad N_{s} = W \\cdot H \\cdot C',
    reverse: 'H = \\frac{N_{s}}{C \\cdot W} \\quad \\text{or} \\quad W = \\frac{N_{s}}{C \\cdot H}',
  },
  variables: [
    { symbol: 'W', description: 'Width', unit: 'px' },
    { symbol: 'H', description: 'Height', unit: 'px' },
    { symbol: 'C', description: 'Samples (channels) per pixel: Mono/Bayer = 1, RGB = 3, RGBA = 4, YUV 4:2:2 = 2, YUV 4:2:0 = 1.5', unit: '–' },
    { symbol: 'N_px', latex: 'N_{px}', description: 'Pixel count', unit: 'px' },
    { symbol: 'N_s', latex: 'N_{s}', description: 'Sample count (array elements)', unit: 'samples' },
  ],
  assumptions: [
    'A Bayer (CFA) raw image has ONE sample per pixel; it only becomes 3 samples per pixel after demosaicing.',
    'Chroma-subsampled YUV formats store a non-integer average number of samples per pixel.',
  ],
  practicalNotes: [
    'The sample count is the length of a NumPy/OpenCV array (H × W × C). Memory = samples × bytes per sample (see Raw image size).',
    'Reverse mode: a non-integer result means the count does not correspond to the given dimension — check for padding or metadata.',
  ],
  modes: [
    { id: 'forward', label: 'W × H × C → count' },
    { id: 'reverse', label: 'Count + one dimension → other' },
  ],
  inputs: [
    { key: 'width', label: 'Width', unit: 'px', default: 1000, min: 1, integer: true, modes: ['forward'] },
    { key: 'height', label: 'Height', unit: 'px', default: 1000, min: 1, integer: true, modes: ['forward'] },
    { key: 'count', label: 'Sample count', unit: 'samples', default: 3000000, min: 1, integer: true, modes: ['reverse'] },
    {
      key: 'known',
      label: 'Known dimension is',
      type: 'select',
      default: 'width',
      options: [
        { value: 'width', label: 'Width (solve height)' },
        { value: 'height', label: 'Height (solve width)' },
      ],
      modes: ['reverse'],
    },
    { key: 'dim', label: 'Known dimension', unit: 'px', default: 1000, min: 1, integer: true, modes: ['reverse'] },
    { key: 'channels', label: 'Samples per pixel', unit: 'C', default: 1, min: 0, exclusiveMin: true, help: 'Mono/Bayer 1, RGB 3, RGBA 4, YUV422 2, YUV420 1.5' },
  ],
  presets: [
    { name: '1000 × 1000 Mono', mode: 'forward', values: { width: 1000, height: 1000, channels: 1 } },
    { name: '1000 × 1000 RGB', mode: 'forward', values: { width: 1000, height: 1000, channels: 3 } },
    { name: '1600 × 720 RGBA (browser ImageData)', mode: 'forward', values: { width: 1600, height: 720, channels: 4 } },
    { name: '3 000 000 RGB samples, W = 1000', mode: 'reverse', values: { count: 3000000, known: 'width', dim: 1000, channels: 3 } },
    { name: '1 728 000 YUV420 samples, W = 1600', mode: 'reverse', values: { count: 1728000, known: 'width', dim: 1600, channels: 1.5 } },
  ],
  compute(v, mode) {
    const c = v.channels as number;
    if (mode === 'reverse') {
      const n = v.count as number;
      const d = v.dim as number;
      const other = otherDimension(n, d, c);
      const solving = v.known === 'width' ? 'Height' : 'Width';
      const warnings: string[] = [];
      if (Math.abs(other - Math.round(other)) > 1e-9) warnings.push(`${solving} is not a whole number — the count is not divisible by ${c} × ${d}.`);
      return {
        results: [
          { label: solving, value: other, unit: 'px', kind: 'theoretical', highlight: true },
          { label: 'Pixel count', value: n / c, unit: 'px', precision: 12 },
          { label: 'Megapixels', value: n / c / 1e6, unit: 'MP' },
        ],
        steps: [
          { label: 'Pixels', latex: `N_{px} = \\frac{N_s}{C} = \\frac{${tex(n, 12)}}{${tex(c)}} = ${tex(n / c, 12)}` },
          { label: solving, latex: `${solving[0]} = \\frac{${tex(n / c, 12)}}{${tex(d)}} = ${tex(other)}\\ \\text{px}` },
        ],
        warnings,
      };
    }
    const w = v.width as number;
    const h = v.height as number;
    const r = sampleCount(w, h, c);
    return {
      results: [
        { label: 'Pixel count', value: r.pixels, unit: 'px', kind: 'theoretical', highlight: true, precision: 15 },
        { label: 'Sample count', value: r.samples, unit: 'samples', kind: 'theoretical', precision: 15 },
        { label: 'Megapixels', value: r.megapixels, unit: 'MP' },
        { label: 'Samples per row', value: w * c, unit: 'samples', precision: 12 },
      ],
      steps: [
        { label: 'Pixels', latex: `N_{px} = ${tex(w)} \\times ${tex(h)} = ${tex(r.pixels, 15)}` },
        { label: 'Samples', latex: `N_{s} = ${tex(r.pixels, 15)} \\times ${tex(c)} = ${tex(r.samples, 15)}` },
      ],
      warnings: c !== Math.round(c) ? ['Non-integer samples per pixel: valid only for chroma-subsampled formats, as an average over a pixel group.'] : [],
    };
  },
  relatedModules: ['m13', 'm08', 'm11'],
  references: [{ title: 'OpenCV Mat — the basic image container', url: 'https://docs.opencv.org/4.x/d6/d6d/tutorial_mat_the_basic_image_container.html', source: 'OpenCV' }],
};

export default def;
