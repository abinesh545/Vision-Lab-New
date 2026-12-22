import type { CalculatorDef } from '../types';
import { kbPerMp } from '@/lib/calc/compression';
import { tex } from '@/lib/calc/validate';

const def: CalculatorDef = {
  id: 'kb-per-mp',
  number: 10,
  title: 'KB per megapixel',
  category: 'Compression',
  description: 'Normalise a compressed file size by its resolution: kilobytes per megapixel and bits per pixel — the basis for comparing encoders and estimating sizes at other resolutions.',
  formula: '\\rho = \\frac{S_{KB}}{W H / 10^{6}}\\ \\text{KB/MP}, \\qquad \\text{bpp} = \\frac{8 \\cdot 1000 \\cdot S_{KB}}{W H}',
  variables: [
    { symbol: 'ρ', latex: '\\rho', description: 'Compressed density', unit: 'KB/MP' },
    { symbol: 'S_KB', latex: 'S_{KB}', description: 'File size (1 KB = 1000 bytes)', unit: 'KB' },
    { symbol: 'W, H', description: 'Image width and height', unit: 'px' },
    { symbol: 'bpp', latex: '\\text{bpp}', description: 'Bits per pixel', unit: 'bit/px' },
  ],
  assumptions: [
    'KB = 1000 bytes. If your tool reports KiB (1024 B), multiply by 1.024 first.',
    'File size includes headers (EXIF, quantisation and Huffman tables ≈ 0.5–20 KB); on small images this inflates KB/MP.',
  ],
  practicalNotes: [
    'KB/MP is a property of one image + encoder + quality setting. It is a reasonable first-order predictor for similar content, not a constant.',
    'Since 1 KB/MP = 0.008 bit/px, 125 KB/MP ≡ 1 bit/px.',
  ],
  inputs: [
    { key: 'kb', label: 'File size', unit: 'KB', default: 64.1, min: 0, exclusiveMin: true },
    { key: 'width', label: 'Width', unit: 'px', default: 1000, min: 1, integer: true },
    { key: 'height', label: 'Height', unit: 'px', default: 444, min: 1, integer: true },
  ],
  presets: [
    { name: '1000 × 444 @ 64.1 KB', description: 'Case study → 144.37 KB/MP.', values: { kb: 64.1, width: 1000, height: 444 } },
    { name: '1600 × 720 @ 180 KB', values: { kb: 180, width: 1600, height: 720 } },
    { name: '1000 × 1000 PNG @ 500 KB', values: { kb: 500, width: 1000, height: 1000 } },
  ],
  compute(v) {
    const kb = v.kb as number;
    const w = v.width as number;
    const h = v.height as number;
    const r = kbPerMp(kb, w, h);
    const warnings: string[] = [];
    if (r.bitsPerPixel > 24) warnings.push('More than 24 bit/px: larger than uncompressed RGB24 — check the inputs (or the file is 16-bit/uncompressed).');
    if (r.megapixels < 0.05) warnings.push('Very small image: fixed header bytes dominate and KB/MP will not scale to large images.');
    return {
      results: [
        { label: 'Density', value: r.kbPerMp, unit: 'KB/MP', kind: 'practical', highlight: true, precision: 5 },
        { label: 'Bits per pixel', value: r.bitsPerPixel, unit: 'bit/px', precision: 5 },
        { label: 'Bytes per pixel', value: r.bytesPerPixel, unit: 'B/px', precision: 5 },
        { label: 'Megapixels', value: r.megapixels, unit: 'MP' },
        { label: 'Ratio vs RGB24', value: 24 / r.bitsPerPixel, unit: ': 1', precision: 4 },
      ],
      steps: [
        { label: 'Megapixels', latex: `\\text{MP} = \\frac{${tex(w)} \\times ${tex(h)}}{10^{6}} = ${tex(r.megapixels)}` },
        { label: 'Density', latex: `\\rho = \\frac{${tex(kb)}}{${tex(r.megapixels)}} = ${tex(r.kbPerMp, 5)}\\ \\text{KB/MP}` },
        { label: 'Bits per pixel', latex: `\\text{bpp} = \\frac{8 \\times ${tex(kb * 1000)}}{${tex(w * h, 12)}} = ${tex(r.bitsPerPixel, 5)}` },
      ],
      warnings,
    };
  },
  relatedModules: ['m12', 'm16'],
  references: [{ title: 'ITU-T T.81 (JPEG)', url: 'https://www.w3.org/Graphics/JPEG/itu-t81.pdf', source: 'ITU-T' }],
};

export default def;
