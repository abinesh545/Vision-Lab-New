import type { CalculatorDef, CalcStep } from '../types';
import { jpegSizeEstimate, kbPerMp } from '@/lib/calc/compression';
import { tex } from '@/lib/calc/validate';
import { formatBytes } from '@/lib/units';

const def: CalculatorDef = {
  id: 'jpeg-size-estimate',
  number: 11,
  title: 'JPEG size estimate',
  category: 'Compression',
  description: 'ESTIMATE the compressed file size at a new resolution by scaling a reference density (KB/MP). The result is an engineering estimate, never a guaranteed size.',
  formula: '\\hat S_{target} \\approx \\rho_{ref} \\cdot \\text{MP}_{target}, \\qquad \\rho_{ref} = \\frac{S_{ref}}{\\text{MP}_{ref}}',
  modeFormulas: {
    density: '\\hat S_{target} \\approx \\rho_{ref} \\cdot \\text{MP}_{target}',
    reference: '\\hat S_{target} \\approx \\frac{S_{ref}}{W_{ref} H_{ref} / 10^{6}} \\cdot \\text{MP}_{target}',
  },
  variables: [
    { symbol: 'Ŝ_target', latex: '\\hat S_{target}', description: 'Estimated compressed size at the target resolution', unit: 'KB' },
    { symbol: 'ρ_ref', latex: '\\rho_{ref}', description: 'Reference density', unit: 'KB/MP' },
    { symbol: 'MP_target', latex: '\\text{MP}_{target}', description: 'Target resolution', unit: 'MP' },
    { symbol: 'S_ref', latex: 'S_{ref}', description: 'Reference file size', unit: 'KB' },
    { symbol: 'k', description: 'Uncertainty spread factor; band = [Ŝ/k, Ŝ·k]', unit: '×' },
  ],
  assumptions: [
    'Same encoder, quality setting, chroma subsampling and similar scene content as the reference.',
    'Linear scaling with pixel count. In practice, higher-resolution images of the SAME scene usually compress better (more inter-pixel redundancy), so the estimate tends to be high; noisier sensors push it up.',
    'KB = 1000 bytes.',
  ],
  practicalNotes: [
    'The point estimate is labelled "estimate". The band (default ×/÷ 1.5) is a judgement call — measure real images from the target camera before sizing storage.',
    'For storage and bandwidth planning, use the upper bound plus a margin.',
  ],
  modes: [
    { id: 'density', label: 'From KB/MP' },
    { id: 'reference', label: 'From reference image' },
  ],
  inputs: [
    { key: 'rho', label: 'Reference density', unit: 'KB/MP', default: 144.369, min: 0, exclusiveMin: true, modes: ['density'] },
    { key: 'refW', label: 'Reference width', unit: 'px', default: 1000, min: 1, integer: true, modes: ['reference'] },
    { key: 'refH', label: 'Reference height', unit: 'px', default: 444, min: 1, integer: true, modes: ['reference'] },
    { key: 'refKB', label: 'Reference file size', unit: 'KB', default: 64.1, min: 0, exclusiveMin: true, modes: ['reference'] },
    { key: 'mp', label: 'Target resolution', unit: 'MP', default: 20, min: 0, exclusiveMin: true },
    { key: 'spread', label: 'Spread factor k', unit: '×', default: 1.5, min: 1, help: '1 = no band' },
  ],
  presets: [
    { name: '1000 × 444 @ 64.1 KB → 20 MP', mode: 'reference', description: 'Case study: ≈ 2887 KB estimated.', values: { refW: 1000, refH: 444, refKB: 64.1, mp: 20 } },
    { name: '144.37 KB/MP → 20 MP', mode: 'density', values: { rho: 144.37, mp: 20 } },
    { name: '144.37 KB/MP → 5 MP', mode: 'density', values: { rho: 144.37, mp: 5 } },
    { name: '1600 × 720 @ 180 KB → 12 MP', mode: 'reference', values: { refW: 1600, refH: 720, refKB: 180, mp: 12 } },
  ],
  compute(v, mode) {
    const mp = v.mp as number;
    const steps: CalcStep[] = [];
    let rho = v.rho as number;
    if (mode === 'reference') {
      const r = kbPerMp(v.refKB as number, v.refW as number, v.refH as number);
      rho = r.kbPerMp;
      steps.push({ label: 'Reference density', latex: `\\rho_{ref} = \\frac{${tex(v.refKB as number)}}{${tex(r.megapixels)}} = ${tex(rho, 6)}\\ \\text{KB/MP}` });
    }
    const e = jpegSizeEstimate(rho, mp, v.spread as number);
    steps.push(
      { label: 'Estimate', latex: `\\hat S \\approx ${tex(rho, 6)} \\times ${tex(mp)} = ${tex(e.estimateKB, 5)}\\ \\text{KB}` },
      { label: 'Uncertainty band', latex: `[${tex(e.estimateKB, 5)} / ${tex(v.spread as number)},\\ ${tex(e.estimateKB, 5)} \\times ${tex(v.spread as number)}] = [${tex(e.lowKB, 4)},\\ ${tex(e.highKB, 4)}]\\ \\text{KB}` },
    );
    return {
      results: [
        { label: 'Estimated size (ESTIMATE)', value: e.estimateKB, unit: 'KB', kind: 'practical', highlight: true, precision: 5 },
        { label: 'Estimated size (MB)', value: e.estimateKB / 1000, unit: 'MB', kind: 'practical', precision: 4 },
        { label: 'Low end of band', value: e.lowKB, unit: 'KB', kind: 'practical', precision: 4 },
        { label: 'High end of band', value: e.highKB, unit: 'KB', kind: 'practical', precision: 4 },
        { label: 'Reference density', value: rho, unit: 'KB/MP', precision: 6 },
        { label: 'Bits per pixel', value: e.bitsPerPixel, unit: 'bit/px', precision: 4 },
        { label: 'Readable', value: `≈ ${formatBytes(e.estimateKB * 1000)} (${formatBytes(e.estimateKB * 1000, 'binary')})` },
      ],
      steps,
      warnings: ['This is an estimate by linear scaling. Real JPEG size depends on content, noise, quality factor and subsampling — verify with sample images.'],
    };
  },
  relatedModules: ['m12', 'm16', 'm25'],
  references: [{ title: 'ITU-T T.81 (JPEG)', url: 'https://www.w3.org/Graphics/JPEG/itu-t81.pdf', source: 'ITU-T' }],
};

export default def;
