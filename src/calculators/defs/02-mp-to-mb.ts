import type { CalculatorDef } from '../types';
import { CalcValidationError } from '../types';
import { mpToBytes } from '@/lib/calc/resolution';
import { PIXEL_FORMAT_OPTIONS, bitsPerPixelFor } from '@/lib/calc/common';
import { tex } from '@/lib/calc/validate';
import { formatBytes } from '@/lib/units';

const def: CalculatorDef = {
  id: 'mp-to-mb',
  number: 2,
  title: 'Megapixels → megabytes',
  category: 'Image size',
  description: 'Uncompressed frame size for a megapixel count and pixel format, in decimal MB, binary MiB and megabits.',
  formula: 'S = \\frac{\\text{MP} \\cdot 10^{6} \\cdot b_{px}}{8}\\ \\text{bytes}',
  variables: [
    { symbol: 'S', description: 'Uncompressed frame size', unit: 'bytes' },
    { symbol: 'MP', latex: '\\text{MP}', description: 'Megapixels (10⁶ px)', unit: 'MP' },
    { symbol: 'b_px', latex: 'b_{px}', description: 'Stored bits per pixel (all channels, including container padding)', unit: 'bit' },
  ],
  assumptions: [
    '1 MB = 10⁶ bytes, 1 MiB = 2²⁰ = 1 048 576 bytes, 1 Mbit = 10⁶ bits.',
    'No row padding, metadata or file headers — use Raw image size for stride alignment.',
    'Bits per pixel are the stored bits: Mono12 (unpacked) = 16, Mono12p (packed) = 12, RGB8 = 24.',
  ],
  practicalNotes: [
    'This is the theoretical payload. On disk, file formats (BMP, TIFF, PNG) add headers; in memory, drivers may pad rows to an alignment boundary.',
    'File managers on Windows display "MB" but compute in MiB — the same file appears ~4.9 % smaller there.',
  ],
  inputs: [
    { key: 'mp', label: 'Megapixels', unit: 'MP', default: 1, min: 0, exclusiveMin: true },
    { key: 'format', label: 'Pixel format', type: 'select', default: 'Mono8', options: PIXEL_FORMAT_OPTIONS },
    { key: 'bpp', label: 'Custom bits per pixel', unit: 'bit', default: 8, min: 0, exclusiveMin: true, help: 'Used only when “Custom” is selected.' },
  ],
  presets: [
    { name: '1 MP Mono8', values: { mp: 1, format: 'Mono8' } },
    { name: '1 MP RGB8 (24-bit)', values: { mp: 1, format: 'RGB8' } },
    { name: '1 MP Mono12 unpacked', values: { mp: 1, format: 'Mono12' } },
    { name: '5 MP BayerRG12p', values: { mp: 5, format: 'BayerRG12p' } },
    { name: '20 MP RGB8', values: { mp: 20, format: 'RGB8' } },
  ],
  compute(v) {
    const fmt = v.format as string;
    if (fmt === 'custom' && !((v.bpp as number) > 0)) throw new CalcValidationError('Custom bits per pixel must be > 0', 'bpp');
    const bpp = bitsPerPixelFor(fmt, v.bpp as number);
    const mp = v.mp as number;
    const s = mpToBytes(mp, bpp);
    return {
      results: [
        { label: 'Size (decimal)', value: s.MB, unit: 'MB', kind: 'theoretical', highlight: true },
        { label: 'Size (binary)', value: s.MiB, unit: 'MiB', kind: 'theoretical' },
        { label: 'Size in megabits', value: s.Mbit, unit: 'Mbit' },
        { label: 'Bytes', value: s.bytes, unit: 'B', precision: 15 },
        { label: 'Bytes per pixel', value: bpp / 8, unit: 'B/px' },
      ],
      steps: [
        { label: 'Bits per pixel', value: `${fmt === 'custom' ? 'Custom' : fmt}: ${bpp} bit = ${bpp / 8} byte per pixel` },
        { label: 'Bytes', latex: `S = \\frac{${tex(mp)} \\times 10^{6} \\times ${tex(bpp)}}{8} = ${tex(s.bytes, 15)}\\ \\text{B}` },
        { label: 'Decimal', latex: `${tex(s.bytes, 15)} / 10^{6} = ${tex(s.MB)}\\ \\text{MB}` },
        { label: 'Binary', latex: `${tex(s.bytes, 15)} / 2^{20} = ${tex(s.MiB)}\\ \\text{MiB}` },
        { label: 'Bits', latex: `${tex(s.bytes, 15)} \\times 8 / 10^{6} = ${tex(s.Mbit)}\\ \\text{Mbit}` },
        { label: 'Human-readable', value: `${formatBytes(s.bytes)} = ${formatBytes(s.bytes, 'binary')}` },
      ],
    };
  },
  relatedModules: ['m13', 'm11', 'm12'],
  references: [{ title: 'IEC 80000-13: binary prefixes (KiB, MiB)', url: 'https://www.iso.org/standard/87648.html', source: 'ISO/IEC' }],
};

export default def;
