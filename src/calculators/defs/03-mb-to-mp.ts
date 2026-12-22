import type { CalculatorDef } from '../types';
import { CalcValidationError } from '../types';
import { bytesToMp, mpToResolution } from '@/lib/calc/resolution';
import { ASPECT_OPTIONS, PIXEL_FORMAT_OPTIONS, SIZE_UNIT_OPTIONS, SIZE_UNITS, bitsPerPixelFor, parseAspect, toBytes } from '@/lib/calc/common';
import { tex } from '@/lib/calc/validate';

const def: CalculatorDef = {
  id: 'mb-to-mp',
  number: 3,
  title: 'Megabytes → megapixels',
  category: 'Image size',
  description: 'Recover the pixel count from an uncompressed buffer or frame size and its pixel format, plus a suggested W × H for a chosen aspect ratio.',
  formula: '\\text{MP} = \\frac{8 \\cdot S}{b_{px} \\cdot 10^{6}}, \\qquad W = \\sqrt{\\text{MP} \\cdot 10^{6} \\cdot \\tfrac{a}{b}}',
  variables: [
    { symbol: 'S', description: 'Uncompressed size', unit: 'bytes' },
    { symbol: 'b_px', latex: 'b_{px}', description: 'Stored bits per pixel', unit: 'bit' },
    { symbol: 'MP', latex: '\\text{MP}', description: 'Megapixels', unit: 'MP' },
    { symbol: 'a:b', latex: 'a{:}b', description: 'Aspect ratio for the suggested resolution', unit: '–' },
  ],
  assumptions: [
    'The size is an uncompressed pixel payload (raw buffer, BMP data block, or camera payload without chunk data).',
    'A compressed file (JPEG/PNG) cannot be converted to megapixels this way — its size depends on content and quality.',
    'Size unit conversion: KB/MB/GB decimal (10³ⁿ), KiB/MiB/GiB binary (2¹⁰ⁿ).',
  ],
  practicalNotes: [
    'If the buffer includes row padding or chunk metadata, the computed MP will be slightly too large; subtract metadata first.',
    'The suggested W × H is a geometric estimate — real sensor resolutions are discrete product choices.',
  ],
  inputs: [
    { key: 'size', label: 'Size', default: 3, min: 0, exclusiveMin: true },
    { key: 'unit', label: 'Size unit', type: 'select', default: 'MB', options: SIZE_UNIT_OPTIONS },
    { key: 'format', label: 'Pixel format', type: 'select', default: 'RGB8', options: PIXEL_FORMAT_OPTIONS },
    { key: 'bpp', label: 'Custom bits per pixel', unit: 'bit', default: 8, min: 0, exclusiveMin: true, help: 'Used only when “Custom” is selected.' },
    { key: 'aspect', label: 'Aspect ratio for suggestion', type: 'select', default: '1:1', options: ASPECT_OPTIONS },
  ],
  presets: [
    { name: '3 MB RGB24 (1000 × 1000)', values: { size: 3, unit: 'MB', format: 'RGB8', aspect: '1:1' } },
    { name: '1.25 MB 10-bit packed', values: { size: 1.25, unit: 'MB', format: 'BayerRG10p', aspect: '1:1' } },
    { name: '3.456 MB RGB24 at 20:9 (1600 × 720)', values: { size: 3.456, unit: 'MB', format: 'RGB8', aspect: '20:9' } },
    { name: '60 MB RGB24 (≈ 20 MP)', values: { size: 60, unit: 'MB', format: 'RGB8', aspect: '3:2' } },
    { name: '16 MiB Mono8', values: { size: 16, unit: 'MiB', format: 'Mono8', aspect: '1:1' } },
  ],
  compute(v) {
    const fmt = v.format as string;
    if (fmt === 'custom' && !((v.bpp as number) > 0)) throw new CalcValidationError('Custom bits per pixel must be > 0', 'bpp');
    const bpp = bitsPerPixelFor(fmt, v.bpp as number);
    const unit = v.unit as string;
    const bytes = toBytes(v.size as number, unit);
    const mp = bytesToMp(bytes, bpp);
    const { a, b } = parseAspect(v.aspect as string);
    const r = mpToResolution(mp, a, b);
    const warnings: string[] = [];
    const px = (bytes * 8) / bpp;
    if (Math.abs(px - Math.round(px)) > 1e-6 + 1e-12 * px) warnings.push('The size is not a whole number of pixels for this format — check the unit (MB vs MiB), the format, or whether headers/metadata are included.');
    return {
      results: [
        { label: 'Megapixels', value: mp, unit: 'MP', kind: 'theoretical', highlight: true },
        { label: 'Pixel count', value: mp * 1e6, unit: 'px', precision: 12 },
        { label: `Suggested resolution (${v.aspect})`, value: `${r.width} × ${r.height}`, unit: 'px', kind: 'practical' },
        { label: 'Size in bytes', value: bytes, unit: 'B', precision: 15 },
      ],
      steps: [
        { label: 'To bytes', latex: `S = ${tex(v.size as number)}\\ \\text{${unit}} \\times ${tex(SIZE_UNITS[unit], 12)} = ${tex(bytes, 15)}\\ \\text{B}` },
        { label: 'Pixels', latex: `N = \\frac{8 \\times ${tex(bytes, 15)}}{${tex(bpp)}} = ${tex(mp * 1e6, 12)}\\ \\text{px}` },
        { label: 'Megapixels', latex: `\\text{MP} = ${tex(mp * 1e6, 12)} / 10^{6} = ${tex(mp)}` },
        { label: 'Suggested W × H', latex: `W = \\sqrt{${tex(mp * 1e6, 12)} \\cdot \\tfrac{${a}}{${b}}} = ${tex(r.widthExact)} \\Rightarrow ${r.width} \\times ${r.height}` },
      ],
      warnings,
    };
  },
  relatedModules: ['m13', 'm11'],
  references: [{ title: 'GenICam Pixel Format Naming Convention (PFNC)', url: 'https://www.emva.org/standards-technology/genicam/', source: 'EMVA' }],
};

export default def;
