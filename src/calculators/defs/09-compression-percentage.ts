import type { CalculatorDef, CalcResult, CalcStep } from '../types';
import { compressedFromReduction, compressionRatio, originalFromReduction } from '@/lib/calc/compression';
import { SIZE_UNIT_OPTIONS } from '@/lib/calc/common';
import { tex } from '@/lib/calc/validate';

const def: CalculatorDef = {
  id: 'compression-percentage',
  number: 9,
  title: 'Compression percentage',
  category: 'Compression',
  description: 'Size reduction in percent from original and compressed sizes, and the reverse: compressed or original size from a reduction percentage.',
  formula: 'p = \\left(1 - \\frac{S_c}{S_u}\\right) \\times 100\\,\\%, \\qquad CR = \\frac{1}{1 - p/100}',
  modeFormulas: {
    percent: 'p = \\left(1 - \\frac{S_c}{S_u}\\right) \\times 100\\,\\%',
    compressed: 'S_c = S_u \\left(1 - \\frac{p}{100}\\right)',
    original: 'S_u = \\frac{S_c}{1 - p/100}',
  },
  variables: [
    { symbol: 'p', description: 'Size reduction', unit: '%' },
    { symbol: 'S_u', latex: 'S_u', description: 'Original (uncompressed) size', unit: 'any size unit' },
    { symbol: 'S_c', latex: 'S_c', description: 'Compressed size', unit: 'same unit' },
    { symbol: 'CR', description: 'Equivalent compression ratio', unit: ': 1' },
  ],
  assumptions: [
    'Both sizes in the same unit.',
    '"Reduced by 95 %" means S_c = 5 % of S_u, i.e. 20:1 — percentages near 100 % hide large ratio differences (95 % = 20:1, 99 % = 100:1).',
    'A negative percentage means the output grew.',
  ],
  practicalNotes: [
    'Percentages are convenient for reports; ratios are better for bandwidth/storage arithmetic because they multiply directly.',
  ],
  modes: [
    { id: 'percent', label: 'Sizes → reduction %' },
    { id: 'compressed', label: '% → compressed size' },
    { id: 'original', label: '% → original size' },
  ],
  inputs: [
    { key: 'unit', label: 'Size unit', type: 'select', default: 'KB', options: SIZE_UNIT_OPTIONS },
    { key: 'su', label: 'Original size S_u', default: 1332, min: 0, exclusiveMin: true, modes: ['percent', 'compressed'] },
    { key: 'sc', label: 'Compressed size S_c', default: 64.1, min: 0, exclusiveMin: true, modes: ['percent', 'original'] },
    { key: 'p', label: 'Reduction p', unit: '%', default: 95, max: 99.9999, modes: ['compressed', 'original'], help: 'Must be < 100 %' },
  ],
  presets: [
    { name: '1332 KB → 64.1 KB (case study)', mode: 'percent', values: { unit: 'KB', su: 1332, sc: 64.1 } },
    { name: '1 MB PNG → 0.5 MB', mode: 'percent', values: { unit: 'MB', su: 1, sc: 0.5 } },
    { name: '3456 KB reduced by 90 %', mode: 'compressed', values: { unit: 'KB', su: 3456, p: 90 } },
    { name: '2887 KB after 95.19 % reduction', mode: 'original', values: { unit: 'KB', sc: 2887, p: 95.19 } },
  ],
  compute(v, mode) {
    const unit = v.unit as string;
    const p = v.p as number;
    let su = v.su as number;
    let sc = v.sc as number;
    const steps: CalcStep[] = [];
    if (mode === 'compressed') {
      sc = compressedFromReduction(su, p);
      steps.push({ label: 'Compressed size', latex: `S_c = ${tex(su)} \\times (1 - ${tex(p)}/100) = ${tex(sc)}\\ \\text{${unit}}` });
    } else if (mode === 'original') {
      su = originalFromReduction(sc, p);
      steps.push({ label: 'Original size', latex: `S_u = \\frac{${tex(sc)}}{1 - ${tex(p)}/100} = ${tex(su)}\\ \\text{${unit}}` });
    }
    const r = compressionRatio(su, sc);
    steps.push(
      { label: 'Reduction', latex: `p = \\left(1 - \\frac{${tex(sc)}}{${tex(su)}}\\right) \\times 100 = ${tex(r.reductionPercent, 5)}\\,\\%` },
      { label: 'Equivalent ratio', latex: `CR = \\frac{1}{1 - ${tex(r.reductionPercent, 5)}/100} = ${tex(r.ratio, 5)} : 1` },
    );
    const headline: CalcResult =
      mode === 'compressed'
        ? { label: 'Compressed size', value: sc, unit, kind: 'theoretical', highlight: true }
        : mode === 'original'
          ? { label: 'Original size', value: su, unit, kind: 'theoretical', highlight: true }
          : { label: 'Size reduction', value: r.reductionPercent, unit: '%', kind: 'theoretical', highlight: true, precision: 5 };
    const results: CalcResult[] = [headline];
    if (mode !== 'percent') results.push({ label: 'Size reduction', value: r.reductionPercent, unit: '%', precision: 5 });
    results.push(
      { label: 'Compressed / original', value: r.fraction * 100, unit: '%', precision: 5 },
      { label: 'Equivalent ratio', value: r.ratio, unit: ': 1', precision: 5 },
      { label: 'Bytes saved', value: su - sc, unit },
    );
    const warnings = r.reductionPercent < 0 ? ['Negative reduction: the output is larger than the input.'] : [];
    return { results, steps, warnings };
  },
  relatedModules: ['m12', 'm16'],
  references: [{ title: 'ITU-T T.81 (JPEG)', url: 'https://www.w3.org/Graphics/JPEG/itu-t81.pdf', source: 'ITU-T' }],
};

export default def;
