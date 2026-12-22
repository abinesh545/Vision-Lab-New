import type { CalculatorDef } from '../types';
import { CalcValidationError } from '../types';
import { rawImageSize } from '@/lib/calc/imageSize';
import { PIXEL_FORMATS } from '@/lib/pixelFormats';
import { formatBytes, grouped, sig } from '@/lib/units';

const def: CalculatorDef = {
  id: 'raw-image-size',
  number: 5,
  title: 'Raw image size',
  category: 'Image size',
  description: 'Uncompressed frame size from resolution and pixel format, including optional row alignment (stride padding) and per-frame metadata.',
  formula: 'S = H \\cdot \\text{align}\\!\\left(\\left\\lceil \\tfrac{W \\cdot b_{px}}{8} \\right\\rceil\\right) + M',
  variables: [
    { symbol: 'S', description: 'Frame size in memory or on the wire', unit: 'bytes' },
    { symbol: 'W', description: 'Image width', unit: 'px' },
    { symbol: 'H', description: 'Image height', unit: 'px' },
    { symbol: 'b_px', latex: 'b_{px}', description: 'Stored bits per pixel (all channels, incl. container padding bits)', unit: 'bit' },
    { symbol: 'align', latex: '\\text{align}', description: 'Round row size up to the stride alignment', unit: 'bytes' },
    { symbol: 'M', description: 'Metadata / chunk data per frame', unit: 'bytes' },
  ],
  assumptions: [
    'Decimal units: 1 MB = 1 000 000 bytes. Binary MiB values are shown separately.',
    'With alignment = 1 the frame is treated as one continuous bit stream (PFNC packed formats pack across row boundaries).',
    'Bits per pixel are the stored (allocated) bits, e.g. Mono12 unpacked = 16 bit, Mono12p = 12 bit.',
    'No compression and no file-container headers (BMP/TIFF headers add bytes on disk).',
  ],
  practicalNotes: [
    'The theoretical size is what the sensor payload occupies. Drivers often allocate buffers with stride alignment (e.g. 4, 16, 64 bytes) — use the alignment input to see the effect.',
    'Transport protocols add their own headers (GVSP leader/trailer, USB3 Vision leader/trailer); see the bandwidth calculator.',
  ],
  inputs: [
    { key: 'width', label: 'Width', unit: 'px', default: 1000, min: 1, integer: true },
    { key: 'height', label: 'Height', unit: 'px', default: 1000, min: 1, integer: true },
    {
      key: 'format',
      label: 'Pixel format',
      type: 'select',
      default: 'Mono8',
      options: [...PIXEL_FORMATS.map((p) => ({ value: p.id, label: `${p.id} (${p.bitsPerPixel} bpp)` })), { value: 'custom', label: 'Custom bits per pixel' }],
    },
    { key: 'bpp', label: 'Custom bits per pixel', unit: 'bit', default: 8, min: 0, exclusiveMin: true, help: 'Used only when “Custom” is selected.' },
    { key: 'align', label: 'Row alignment', unit: 'bytes', default: 1, min: 1, integer: true, help: '1 = no padding' },
    { key: 'meta', label: 'Metadata per frame', unit: 'bytes', default: 0, min: 0, integer: true },
  ],
  presets: [
    { name: '1000×1000 Mono8', values: { width: 1000, height: 1000, format: 'Mono8' } },
    { name: '1000×1000 BayerRG10p', description: 'Packed 10-bit: 1.25 bytes per pixel.', values: { width: 1000, height: 1000, format: 'BayerRG10p' } },
    { name: '1000×1000 BayerRG12 (16-bit container)', values: { width: 1000, height: 1000, format: 'BayerRG12' } },
    { name: '1000×1000 RGB24', values: { width: 1000, height: 1000, format: 'RGB8' } },
    { name: '1600×720 RGB24', values: { width: 1600, height: 720, format: 'RGB8' } },
    { name: '5 MP (2448×2048) Mono12p', values: { width: 2448, height: 2048, format: 'Mono12p' } },
    { name: 'Odd width + 4-byte stride', description: 'BMP-style 4-byte row alignment on a 1001-px RGB24 row.', values: { width: 1001, height: 100, format: 'RGB8', align: 4 } },
  ],
  compute(v) {
    const width = v.width as number;
    const height = v.height as number;
    const formatId = v.format as string;
    if (formatId === 'custom' && !((v.bpp as number) > 0)) throw new CalcValidationError('Custom bits per pixel must be > 0', 'bpp');
    const r = rawImageSize({ width, height, formatId, bitsPerPixel: v.bpp as number, rowAlignment: v.align as number, metadataBytes: v.meta as number });
    const warnings: string[] = [];
    if (r.paddingPerRow > 0) warnings.push(`Each row carries ${r.paddingPerRow} padding byte(s); always use the stride, not width × bytes-per-pixel, when indexing rows.`);
    if (formatId.includes('RAW1') && width % (formatId.includes('10') ? 4 : 2) !== 0) warnings.push('MIPI packed formats require the row width to be a multiple of the packing group (4 px for RAW10, 2 px for RAW12).');
    return {
      results: [
        { label: 'Frame size', value: r.totalBytes / 1e6, unit: 'MB', kind: 'theoretical', highlight: true },
        { label: 'Frame size (binary)', value: r.totalBytes / 1024 ** 2, unit: 'MiB', kind: 'theoretical' },
        { label: 'Frame size', value: r.totalBytes, unit: 'bytes', precision: 12 },
        { label: 'Pixel count', value: r.pixels, unit: 'px', precision: 12 },
        { label: 'Bytes per pixel', value: r.bitsPerPixel / 8, unit: 'B/px' },
        { label: 'Row stride', value: r.stride, unit: 'bytes', precision: 12 },
      ],
      steps: [
        { label: 'Pixel count', latex: `N = ${width} \\times ${height} = ${grouped(r.pixels).replace(/ /g, '\\,')}\\ \\text{px}` },
        { label: 'Bytes per row', latex: `\\left\\lceil \\tfrac{${width} \\times ${r.bitsPerPixel}}{8} \\right\\rceil = ${r.rowBytes}\\ \\text{B}` },
        ...(r.paddingPerRow > 0 ? [{ label: 'Aligned stride', latex: `\\text{align}(${r.rowBytes}, ${v.align}) = ${r.stride}\\ \\text{B}\\ (${r.paddingPerRow}\\ \\text{B padding})` }] : []),
        { label: 'Total', latex: `S = ${r.totalBytes - (v.meta as number)} + ${v.meta} = ${r.totalBytes}\\ \\text{B}` },
        { label: 'Unit conversion', value: `${formatBytes(r.totalBytes)} = ${formatBytes(r.totalBytes, 'binary')} (${sig(r.megapixels)} MP)` },
      ],
      warnings,
    };
  },
  relatedModules: ['m11', 'm12', 'm13'],
  references: [{ title: 'GenICam Pixel Format Naming Convention (PFNC)', url: 'https://www.emva.org/standards-technology/genicam/', source: 'EMVA' }],
};

export default def;
