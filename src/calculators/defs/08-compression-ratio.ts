import type { CalculatorDef, CalcResult, CalcStep } from '../types';
import { bitsPerPixel, compressedFromRatio, compressionRatio, uncompressedFromRatio } from '@/lib/calc/compression';
import { SIZE_UNIT_OPTIONS, toBytes } from '@/lib/calc/common';
import { tex } from '@/lib/calc/validate';
import { formatBytes, sig } from '@/lib/units';

const def: CalculatorDef = {
  id: 'compression-ratio',
  number: 8,
  title: 'Compression ratio',
  category: 'Compression',
  description: 'Compression ratio and bits per pixel from uncompressed and compressed sizes — or the size implied by a ratio.',
  formula: 'CR = \\frac{S_u}{S_c}, \\qquad \\text{bpp}_c = \\frac{8\\, S_c}{W H}',
  modeFormulas: {
    ratio: 'CR = \\frac{S_u}{S_c}, \\qquad \\text{bpp}_c = \\frac{8\\, S_c}{W H}',
    compressed: 'S_c = \\frac{S_u}{CR}',
    uncompressed: 'S_u = S_c \\cdot CR',
  },
  variables: [
    { symbol: 'S_u', latex: 'S_u', description: 'Uncompressed size (raw pixel payload)', unit: 'bytes' },
    { symbol: 'S_c', latex: 'S_c', description: 'Compressed size (file or stream)', unit: 'bytes' },
    { symbol: 'CR', description: 'Compression ratio, written CR:1', unit: '–' },
    { symbol: 'W, H', description: 'Image width and height', unit: 'px' },
    { symbol: 'bpp_c', latex: '\\text{bpp}_c', description: 'Compressed bits per pixel', unit: 'bit/px' },
  ],
  assumptions: [
    'Both sizes are in the same unit (the unit selector applies to both).',
    'S_u is the raw pixel payload (e.g. W × H × 3 bytes for RGB24). Ratios quoted against a 16-bit container or including headers are not comparable.',
    'The ratio of one image does not predict another: compressed size depends on content, noise and quality settings.',
  ],
  practicalNotes: [
    'Lossless codecs (PNG, TIFF-LZW, JPEG-LS) typically reach only ~1.5–3:1 on noisy industrial images; lossy JPEG ~10–30:1 at good visual quality. Typical ranges, not guarantees.',
    'Sensor noise is incompressible: raising gain lowers the achievable lossless ratio.',
  ],
  modes: [
    { id: 'ratio', label: 'Sizes → ratio' },
    { id: 'compressed', label: 'Ratio → compressed size' },
    { id: 'uncompressed', label: 'Ratio → original size' },
  ],
  inputs: [
    { key: 'unit', label: 'Size unit (both sizes)', type: 'select', default: 'KB', options: SIZE_UNIT_OPTIONS },
    { key: 'su', label: 'Uncompressed size S_u', default: 1332, min: 0, exclusiveMin: true, modes: ['ratio', 'compressed'] },
    { key: 'sc', label: 'Compressed size S_c', default: 64.1, min: 0, exclusiveMin: true, modes: ['ratio', 'uncompressed'] },
    { key: 'cr', label: 'Compression ratio CR', unit: ': 1', default: 20, min: 0, exclusiveMin: true, modes: ['compressed', 'uncompressed'] },
    { key: 'width', label: 'Width', unit: 'px', default: 1000, min: 1, integer: true, help: 'For bits per pixel' },
    { key: 'height', label: 'Height', unit: 'px', default: 444, min: 1, integer: true },
  ],
  presets: [
    { name: '1000 × 444 RGB24 → 64.1 KB JPEG', mode: 'ratio', description: 'Case study: 1 332 000 B raw vs 64.1 KB JPEG ≈ 20.8:1.', values: { unit: 'KB', su: 1332, sc: 64.1, width: 1000, height: 444 } },
    { name: '1000 × 1000 Mono8 → 500 KB PNG', mode: 'ratio', values: { unit: 'KB', su: 1000, sc: 500, width: 1000, height: 1000 } },
    { name: '1600 × 720 RGB24 at 15:1', mode: 'compressed', values: { unit: 'KB', su: 3456, cr: 15, width: 1600, height: 720 } },
    { name: '64.1 KB at 20.78:1 → original', mode: 'uncompressed', values: { unit: 'KB', sc: 64.1, cr: 20.78, width: 1000, height: 444 } },
  ],
  compute(v, mode) {
    const unit = v.unit as string;
    const px = (v.width as number) * (v.height as number);
    let su = v.su as number;
    let sc = v.sc as number;
    const cr = v.cr as number;
    const steps: CalcStep[] = [];
    if (mode === 'compressed') {
      sc = compressedFromRatio(su, cr);
      steps.push({ label: 'Compressed size', latex: `S_c = \\frac{${tex(su)}}{${tex(cr)}} = ${tex(sc)}\\ \\text{${unit}}` });
    } else if (mode === 'uncompressed') {
      su = uncompressedFromRatio(sc, cr);
      steps.push({ label: 'Original size', latex: `S_u = ${tex(sc)} \\times ${tex(cr)} = ${tex(su)}\\ \\text{${unit}}` });
    }
    const r = compressionRatio(su, sc);
    const suB = toBytes(su, unit);
    const scB = toBytes(sc, unit);
    const bppC = bitsPerPixel(scB, px);
    const bppU = bitsPerPixel(suB, px);
    steps.push(
      { label: 'Ratio', latex: `CR = \\frac{${tex(su)}}{${tex(sc)}} = ${tex(r.ratio, 5)} : 1` },
      { label: 'Size reduction', latex: `\\left(1 - \\frac{${tex(sc)}}{${tex(su)}}\\right) \\times 100 = ${tex(r.reductionPercent, 5)}\\,\\%` },
      { label: 'Compressed bits per pixel', latex: `\\text{bpp}_c = \\frac{8 \\times ${tex(scB)}}{${tex(px, 12)}} = ${tex(bppC, 5)}` },
      { label: 'Uncompressed bits per pixel', latex: `\\text{bpp}_u = \\frac{8 \\times ${tex(suB)}}{${tex(px, 12)}} = ${tex(bppU, 5)}` },
    );
    const warnings: string[] = [];
    if (r.ratio < 1) warnings.push('Ratio < 1: the "compressed" file is larger than the raw data (headers on tiny images, or already-compressed/noisy content).');
    if (![8, 10, 12, 16, 24, 30, 32, 36, 48].some((b) => Math.abs(bppU - b) < 0.05))
      warnings.push(`Uncompressed size implies ${sig(bppU, 4)} bit/px — check that S_u matches W × H × bytes per pixel.`);
    const headline: CalcResult =
      mode === 'compressed'
        ? { label: 'Compressed size', value: sc, unit, kind: 'theoretical', highlight: true }
        : mode === 'uncompressed'
          ? { label: 'Original size', value: su, unit, kind: 'theoretical', highlight: true }
          : { label: 'Compression ratio', value: r.ratio, unit: ': 1', kind: 'theoretical', highlight: true, precision: 5 };
    const results: CalcResult[] = [headline];
    if (mode !== 'ratio') results.push({ label: 'Compression ratio', value: r.ratio, unit: ': 1', precision: 5 });
    results.push(
      { label: 'Size reduction', value: r.reductionPercent, unit: '%', precision: 5 },
      { label: 'Compressed bits per pixel', value: bppC, unit: 'bit/px', precision: 5 },
      { label: 'Uncompressed bits per pixel', value: bppU, unit: 'bit/px', precision: 5 },
      { label: 'Sizes', value: `${formatBytes(suB)} → ${formatBytes(scB)}` },
    );
    return { results, steps, warnings };
  },
  relatedModules: ['m12', 'm13', 'm16'],
  references: [
    { title: 'ITU-T T.81 (JPEG) — Digital compression and coding of continuous-tone still images', url: 'https://www.w3.org/Graphics/JPEG/itu-t81.pdf', source: 'ITU-T' },
    { title: 'PNG Specification (Third Edition)', url: 'https://www.w3.org/TR/png-3/', source: 'W3C' },
  ],
};

export default def;
