import type { CalculatorDef, CalcResult } from '../types';
import { tur, visionBudget } from '@/lib/calc/uncertainty';
import { tex } from '@/lib/calc/validate';

const def: CalculatorDef = {
  id: 'uncertainty-budget',
  number: 30,
  title: 'Measurement uncertainty budget',
  category: 'Measurement',
  description: 'GUM-style budget for a vision length measurement: standard uncertainties of pixel quantisation or sub-pixel edges, calibration, distortion residual, thermal expansion, vibration and repeatability → combined (RSS) and expanded uncertainty, compared with the tolerance.',
  formula: 'u_c = \\sqrt{\\sum_i u_i^{2}}, \\qquad U = k\\,u_c, \\qquad \\text{TUR} = \\frac{T/2}{U}',
  variables: [
    { symbol: 'u_i', latex: 'u_i', description: 'Standard uncertainty of contributor i', unit: 'µm' },
    { symbol: 'u_c', latex: 'u_c', description: 'Combined standard uncertainty', unit: 'µm' },
    { symbol: 'k', description: 'Coverage factor (k = 2 ≈ 95 % for a normal distribution)', unit: '–' },
    { symbol: 'U', description: 'Expanded uncertainty', unit: 'µm' },
    { symbol: 'T', description: 'Total tolerance band (±T/2)', unit: 'µm' },
    { symbol: 'q', description: 'Object pixel size; quantisation u = q/√12 per edge', unit: 'µm' },
    { symbol: 'α', latex: '\\alpha', description: 'Thermal expansion coefficient; ΔL = α·L·ΔT, u = ΔL/√3', unit: 'ppm/K' },
  ],
  assumptions: [
    'Contributors are uncorrelated (RSS). Correlated effects (e.g. common thermal drift of part and fixture) need covariance terms.',
    'Type B conversions: quantisation q/√12; distortion residual and thermal bound rectangular (a/√3); vibration amplitude U-shaped (a/√2). Calibration is entered as a standard uncertainty (certificate U / k).',
    'A length uses two edges: edge contribution × √2 (independent edges).',
    'TUR rule of thumb: ≥ 4:1 acceptable, ≥ 10:1 preferred (MSA / ISO 14253-1 decision rules differ — follow your quality system).',
  ],
  practicalNotes: [
    'Theoretical: the budget. Practical: verify with a gauge R&R / repeated measurement of a certified artefact; the measured spread must be consistent with u_c.',
    'The largest contributor dominates the RSS — improve it first; halving a small term barely changes u_c.',
  ],
  inputs: [
    { key: 'pixel', label: 'Object pixel size q', unit: 'µm', default: 7.324, min: 0, exclusiveMin: true, help: '15 mm / 2048 px' },
    { key: 'method', label: 'Edge location', type: 'select', default: 'subpixel', options: [{ value: 'pixel', label: 'Whole pixel (u = q/√12)' }, { value: 'subpixel', label: 'Sub-pixel (σ in px)' }] },
    { key: 'sigma', label: 'Sub-pixel edge σ', unit: 'px', default: 0.1, min: 0 },
    { key: 'edges', label: 'Edges in the measurement', default: 2, min: 1, integer: true },
    { key: 'cal', label: 'Calibration standard uncertainty', unit: 'µm', default: 1, min: 0 },
    { key: 'dist', label: 'Distortion residual (± bound)', unit: 'µm', default: 2, min: 0 },
    { key: 'alpha', label: 'Expansion coefficient α', unit: 'ppm/K', default: 23, min: 0, help: 'Aluminium ≈ 23, steel ≈ 11.5' },
    { key: 'length', label: 'Measured length L', unit: 'mm', default: 10, min: 0 },
    { key: 'dT', label: 'Temperature deviation ΔT (±)', unit: 'K', default: 2, min: 0 },
    { key: 'vib', label: 'Vibration amplitude (peak)', unit: 'µm', default: 1, min: 0 },
    { key: 'rep', label: 'Repeatability σ', unit: 'µm', default: 1.5, min: 0 },
    { key: 'k', label: 'Coverage factor k', type: 'select', default: '2', options: [{ value: '1', label: 'k = 1 (≈ 68 %)' }, { value: '2', label: 'k = 2 (≈ 95 %)' }, { value: '3', label: 'k = 3 (≈ 99.7 %)' }] },
    { key: 'tol', label: 'Tolerance band T (total)', unit: 'µm', default: 100, min: 0, exclusiveMin: true, help: '±0.05 mm → 100 µm' },
  ],
  presets: [
    { name: 'FOV 15 mm / 2048 px, sub-pixel, ±0.05 mm', values: { pixel: 7.324, method: 'subpixel', sigma: 0.1, cal: 1, dist: 2, alpha: 23, length: 10, dT: 2, vib: 1, rep: 1.5, k: '2', tol: 100 } },
    { name: 'Same, whole-pixel edges', values: { pixel: 7.324, method: 'pixel', cal: 1, dist: 2, alpha: 23, length: 10, dT: 2, vib: 1, rep: 1.5, k: '2', tol: 100 } },
    { name: 'Coarse: 15 mm / 1000 px, ±0.02 mm', values: { pixel: 15, method: 'subpixel', sigma: 0.2, cal: 2, dist: 5, alpha: 11.5, length: 12, dT: 5, vib: 2, rep: 3, k: '2', tol: 40 } },
  ],
  compute(v) {
    const k = Number(v.k);
    const b = visionBudget({
      pixelUm: v.pixel as number,
      edgeMethod: v.method as 'pixel' | 'subpixel',
      subpixelSigmaPx: v.sigma as number,
      edges: v.edges as number,
      calibrationUm: v.cal as number,
      distortionUm: v.dist as number,
      alphaPpmPerK: v.alpha as number,
      lengthMm: v.length as number,
      deltaTK: v.dT as number,
      vibrationUm: v.vib as number,
      repeatabilityUm: v.rep as number,
      k,
    });
    const T = v.tol as number;
    const t = tur(T / 2, b.U);
    const warnings: string[] = [];
    if (t.verdict === 'insufficient') warnings.push(`TUR ${t.ratio.toFixed(2)}:1 < 3:1 — the system cannot reliably verify this tolerance. Reduce the dominant contributor (${b.dominant}).`);
    else if (t.verdict === 'marginal') warnings.push(`TUR ${t.ratio.toFixed(2)}:1 is marginal (3–4:1); guard-banding is needed.`);
    const rows: CalcResult[] = b.contributors.map((c) => ({ label: `u: ${c.name}`, value: `${c.u.toFixed(3)} µm (${(c.share * 100).toFixed(1)} %)` }));
    return {
      results: [
        { label: 'Expanded uncertainty U', value: b.U, unit: 'µm', kind: 'theoretical', highlight: true, precision: 4 },
        { label: 'Combined standard uncertainty u_c', value: b.uc, unit: 'µm', kind: 'theoretical', precision: 4 },
        { label: 'TUR (T/2 : U)', value: t.ratio, unit: ': 1', kind: 'practical', highlight: true, precision: 3 },
        { label: 'Verdict', value: t.verdict },
        { label: 'Dominant contributor', value: b.dominant },
        { label: 'U as % of tolerance band', value: (b.U / T) * 100, unit: '%', precision: 3 },
        ...rows,
      ],
      steps: [
        { label: 'Edge term', latex: v.method === 'pixel' ? `u_{edge} = \\frac{${tex(v.pixel as number)}}{\\sqrt{12}}\\sqrt{${v.edges}} = ${tex(b.contributors[0].u, 4)}\\ \\mu\\text{m}` : `u_{edge} = ${tex(v.sigma as number)} \\times ${tex(v.pixel as number)} \\times \\sqrt{${v.edges}} = ${tex(b.contributors[0].u, 4)}\\ \\mu\\text{m}` },
        { label: 'Thermal bound', latex: `\\Delta L = ${tex(v.alpha as number)}\\times 10^{-6} \\times ${tex(v.length as number)}\\,\\text{mm} \\times ${tex(v.dT as number)} = ${tex(b.thermalBoundUm, 4)}\\ \\mu\\text{m} \\Rightarrow u = ${tex(b.thermalBoundUm / Math.sqrt(3), 4)}` },
        { label: 'Combined', latex: `u_c = \\sqrt{${b.contributors.map((c) => tex(c.u, 3) + '^2').join(' + ')}} = ${tex(b.uc, 4)}\\ \\mu\\text{m}` },
        { label: 'Expanded', latex: `U = ${k} \\times ${tex(b.uc, 4)} = ${tex(b.U, 4)}\\ \\mu\\text{m}` },
        { label: 'TUR', latex: `\\text{TUR} = \\frac{${tex(T)}/2}{${tex(b.U, 4)}} = ${tex(t.ratio, 3)}` },
      ],
      warnings,
    };
  },
  relatedModules: ['m24', 'm05', 'm25'],
  references: [
    { title: 'JCGM 100:2008 — Guide to the Expression of Uncertainty in Measurement (GUM)', url: 'https://www.bipm.org/en/committees/jc/jcgm/publications', source: 'BIPM' },
    { title: 'ISO 14253-1: Decision rules for verifying conformity', url: 'https://www.iso.org/standard/64634.html', source: 'ISO' },
  ],
};

export default def;
