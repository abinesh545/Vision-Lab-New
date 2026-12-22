import type { CalculatorDef } from '../types';
import { packingComparison } from '@/lib/calc/resolution';
import { tex } from '@/lib/calc/validate';
import { formatBytes } from '@/lib/units';

const def: CalculatorDef = {
  id: 'packed-vs-unpacked',
  number: 6,
  title: 'Packed vs unpacked storage',
  category: 'Image size',
  description: 'Compare contiguous bit packing (PFNC Mono10p/12p, MIPI RAW10/RAW12) with an unpacked 16-bit container and with 8-bit truncation for a given resolution and bit depth.',
  formula: 'S_{packed} = \\left\\lceil \\frac{W H b}{8} \\right\\rceil, \\quad S_{cont} = \\frac{W H \\, b_{c}}{8}, \\quad \\text{saving} = 1 - \\frac{S_{packed}}{S_{cont}}',
  variables: [
    { symbol: 'W, H', description: 'Image width and height', unit: 'px' },
    { symbol: 'b', description: 'Valid bits per sample (ADC / pipeline depth)', unit: 'bit' },
    { symbol: 'b_c', latex: 'b_{c}', description: 'Container bits: 8 (b ≤ 8), 16 (9–16), 32 (> 16)', unit: 'bit' },
    { symbol: 'S_packed', latex: 'S_{packed}', description: 'Packed size', unit: 'bytes' },
    { symbol: 'S_cont', latex: 'S_{cont}', description: 'Unpacked container size', unit: 'bytes' },
  ],
  assumptions: [
    'One sample per pixel (mono or Bayer raw). Multiply by channels for RGB.',
    'PFNC "p" formats and MIPI RAWn have the same size but DIFFERENT bit layouts; GigE legacy Mono12Packed is a third layout.',
    'No row padding (PFNC packed formats pack across row ends; MIPI requires the line length to be a multiple of the packing group).',
  ],
  practicalNotes: [
    'Packed formats reduce link bandwidth and memory but must be unpacked (CPU/GPU) before most processing libraries can use them.',
    'Truncating to 8 bit saves the most but discards b − 8 least-significant bits — fine for display, often not for measurement or HDR.',
  ],
  inputs: [
    { key: 'width', label: 'Width', unit: 'px', default: 1000, min: 1, integer: true },
    { key: 'height', label: 'Height', unit: 'px', default: 1000, min: 1, integer: true },
    { key: 'bits', label: 'Bit depth', unit: 'bit', default: 10, min: 1, max: 32, integer: true },
  ],
  presets: [
    { name: '1000 × 1000 10-bit', values: { width: 1000, height: 1000, bits: 10 } },
    { name: '1000 × 1000 12-bit', values: { width: 1000, height: 1000, bits: 12 } },
    { name: '5 MP (2448 × 2048) 12-bit', values: { width: 2448, height: 2048, bits: 12 } },
    { name: '1600 × 720 14-bit', values: { width: 1600, height: 720, bits: 14 } },
  ],
  compute(v) {
    const w = v.width as number;
    const h = v.height as number;
    const b = v.bits as number;
    const r = packingComparison(w, h, b);
    const warnings: string[] = [];
    if (r.paddingBitsPerPixel === 0) warnings.push(`${b}-bit data already fills its ${r.containerBits}-bit container — packing gives no saving.`);
    if (r.mipiGroup && r.mipiGroup > 1 && w % r.mipiGroup !== 0) warnings.push(`MIPI RAW${b} packs ${r.mipiGroup} pixels per group; width ${w} is not a multiple of ${r.mipiGroup}.`);
    if (!r.mipiGroup) warnings.push(`There is no standard MIPI CSI-2 RAW${b} data type.`);
    if (b < 8) warnings.push('Below 8 bit the 8-bit row is simply the 8-bit container (no bits are lost).');
    return {
      results: [
        { label: `Packed (${b} bit/px)`, value: r.packedBytes / 1e6, unit: 'MB', kind: 'theoretical', highlight: true },
        { label: `Unpacked ${r.containerBits}-bit container`, value: r.containerBytes / 1e6, unit: 'MB', kind: 'theoretical' },
        { label: '8-bit (truncated)', value: r.eightBitBytes / 1e6, unit: 'MB', kind: 'theoretical' },
        { label: 'Saving packed vs container', value: r.savingPercent, unit: '%', precision: 4, highlight: true },
        { label: 'Container overhead', value: r.containerOverhead, unit: '×', precision: 4 },
        { label: 'Padding bits per pixel', value: r.paddingBitsPerPixel, unit: 'bit' },
        { label: 'Bits lost by 8-bit truncation', value: Math.max(0, b - 8), unit: 'bit' },
        { label: 'MIPI packing group', value: r.mipiGroup ? `${r.mipiGroup} px` : 'n/a' },
      ],
      steps: [
        { label: 'Pixels', latex: `N = ${tex(w)} \\times ${tex(h)} = ${tex(r.pixels, 15)}` },
        { label: 'Packed', latex: `S_{packed} = \\left\\lceil \\frac{${tex(r.pixels, 15)} \\times ${b}}{8} \\right\\rceil = ${tex(r.packedBytes, 15)}\\ \\text{B}` },
        { label: 'Container', latex: `S_{cont} = \\frac{${tex(r.pixels, 15)} \\times ${r.containerBits}}{8} = ${tex(r.containerBytes, 15)}\\ \\text{B}` },
        { label: 'Saving', latex: `1 - \\frac{${tex(r.packedBytes, 15)}}{${tex(r.containerBytes, 15)}} = ${tex(r.savingPercent, 4)}\\,\\%` },
        { label: 'Human-readable', value: `packed ${formatBytes(r.packedBytes)} · container ${formatBytes(r.containerBytes)} · 8-bit ${formatBytes(r.eightBitBytes)}` },
      ],
      warnings,
    };
  },
  relatedModules: ['m11', 'm13', 'm07', 'm15'],
  references: [
    { title: 'GenICam Pixel Format Naming Convention (PFNC) 2.x', url: 'https://www.emva.org/standards-technology/genicam/', source: 'EMVA' },
    { title: 'MIPI CSI-2 specification overview', url: 'https://www.mipi.org/specifications/csi-2', source: 'MIPI Alliance' },
  ],
};

export default def;
