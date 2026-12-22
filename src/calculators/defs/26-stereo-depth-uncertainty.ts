import type { CalculatorDef, CalcResult, CalcStep } from '../types';
import { baselineForUncertainty, depthUncertainty, disparityFromDepth, maxDepthForUncertainty } from '@/lib/calc/stereo';
import { D405_NOTE, FOCAL_INPUTS, stereoFocalPx } from '@/lib/calc/stereoInputs';
import { tex } from '@/lib/calc/validate';

const def: CalculatorDef = {
  id: 'stereo-depth-uncertainty',
  number: 26,
  title: 'Stereo depth uncertainty',
  category: '3D',
  description: 'Depth resolution / uncertainty of a stereo system from first-order error propagation: ΔZ grows with Z². Reverse modes give the maximum range for an allowed ΔZ, or the baseline needed.',
  formula: '\\Delta Z = \\frac{Z^{2}\\,\\Delta d}{f_{px}\\,B}',
  modeFormulas: {
    dz: '\\Delta Z = \\frac{Z^{2}\\,\\Delta d}{f_{px}\\,B}',
    zmax: 'Z_{max} = \\sqrt{\\frac{\\Delta Z\\, f_{px}\\, B}{\\Delta d}}',
    baseline: 'B = \\frac{Z^{2}\\,\\Delta d}{f_{px}\\,\\Delta Z}',
  },
  variables: [
    { symbol: 'ΔZ', latex: '\\Delta Z', description: 'Depth uncertainty (1σ if Δd is 1σ)', unit: 'mm' },
    { symbol: 'Z', description: 'Depth', unit: 'mm' },
    { symbol: 'Δd', latex: '\\Delta d', description: 'Disparity uncertainty (sub-pixel matching precision)', unit: 'px' },
    { symbol: 'f_px', latex: 'f_{px}', description: 'Focal length in pixels', unit: 'px' },
    { symbol: 'B', description: 'Baseline', unit: 'mm' },
  ],
  assumptions: [
    'First-order (derivative) propagation of Z = f·B/d; valid while Δd ≪ d.',
    'Δd is the matcher\'s disparity precision — typically 0.05–0.25 px for good texture, much worse on low texture, reflections or occlusions (ESTIMATE; measure on a flat target).',
    'Calibration errors (f, B, rectification) add systematic depth errors not included here.',
  ],
  practicalNotes: [
    'Doubling the range quadruples ΔZ; doubling the baseline or f_px halves it (but increases the minimum depth and occlusions).',
    'Vendors quote RMS depth error at a given range (e.g. "< 2 % at 2 m") — compare like with like.',
  ],
  modes: [
    { id: 'dz', label: 'Depth → ΔZ' },
    { id: 'zmax', label: 'Allowed ΔZ → max depth' },
    { id: 'baseline', label: 'Allowed ΔZ → baseline' },
  ],
  inputs: [
    ...FOCAL_INPUTS,
    { key: 'baseline', label: 'Baseline B', unit: 'mm', default: 50, min: 0, exclusiveMin: true, modes: ['dz', 'zmax'] },
    { key: 'z', label: 'Depth Z', unit: 'mm', default: 1000, min: 0, exclusiveMin: true, modes: ['dz', 'baseline'] },
    { key: 'dd', label: 'Disparity precision Δd', unit: 'px', default: 0.1, min: 0, exclusiveMin: true },
    { key: 'dz', label: 'Allowed ΔZ', unit: 'mm', default: 1, min: 0, exclusiveMin: true, modes: ['zmax', 'baseline'] },
  ],
  presets: [
    { name: 'D405-like at 70 mm (B 18 mm*, 87° HFOV)', description: D405_NOTE, mode: 'dz', values: { fsrc: 'hfov', hfov: 87, width: 1280, baseline: 18, z: 70, dd: 0.1 } },
    { name: 'D405-like at 500 mm', description: D405_NOTE, mode: 'dz', values: { fsrc: 'hfov', hfov: 87, width: 1280, baseline: 18, z: 500, dd: 0.1 } },
    { name: '6 mm / 3.45 µm, B 50 mm, Z 1 m', mode: 'dz', values: { fsrc: 'mm', fmm: 6, pitch: 3.45, baseline: 50, z: 1000, dd: 0.1 } },
    { name: 'Range for ΔZ ≤ 1 mm', mode: 'zmax', values: { fsrc: 'mm', fmm: 6, pitch: 3.45, baseline: 50, dd: 0.1, dz: 1 } },
    { name: 'Baseline for ΔZ 0.5 mm at 1 m', mode: 'baseline', values: { fsrc: 'mm', fmm: 12, pitch: 3.45, z: 1000, dd: 0.1, dz: 0.5 } },
  ],
  compute(v, mode) {
    const { fPx, how } = stereoFocalPx(v);
    const dd = v.dd as number;
    const steps: CalcStep[] = [{ label: 'Focal length in pixels', latex: how }];
    const warnings: string[] = [];
    if (v.fsrc === 'hfov') warnings.push(D405_NOTE);
    let head: CalcResult;
    let Z: number;
    let B: number;
    if (mode === 'zmax') {
      B = v.baseline as number;
      Z = maxDepthForUncertainty(fPx, B, v.dz as number, dd);
      head = { label: 'Max depth', value: Z, unit: 'mm', kind: 'theoretical', highlight: true, precision: 5 };
      steps.push({ label: 'Max depth', latex: `Z_{max} = \\sqrt{\\frac{${tex(v.dz as number)} \\times ${tex(fPx)} \\times ${tex(B)}}{${tex(dd)}}} = ${tex(Z, 5)}\\ \\text{mm}` });
    } else if (mode === 'baseline') {
      Z = v.z as number;
      B = baselineForUncertainty(fPx, Z, v.dz as number, dd);
      head = { label: 'Required baseline', value: B, unit: 'mm', kind: 'theoretical', highlight: true, precision: 5 };
      steps.push({ label: 'Baseline', latex: `B = \\frac{${tex(Z)}^2 \\times ${tex(dd)}}{${tex(fPx)} \\times ${tex(v.dz as number)}} = ${tex(B, 5)}\\ \\text{mm}` });
    } else {
      Z = v.z as number;
      B = v.baseline as number;
      const dz = depthUncertainty(fPx, B, Z, dd);
      head = { label: 'Depth uncertainty ΔZ', value: dz, unit: 'mm', kind: 'theoretical', highlight: true, precision: 4 };
      steps.push({ label: 'ΔZ', latex: `\\Delta Z = \\frac{${tex(Z)}^2 \\times ${tex(dd)}}{${tex(fPx)} \\times ${tex(B)}} = ${tex(dz, 4)}\\ \\text{mm}` });
    }
    const d = disparityFromDepth(fPx, B, Z);
    const dz = depthUncertainty(fPx, B, Z, dd);
    if (dd >= d * 0.1) warnings.push('Δd is more than 10 % of the disparity — first-order propagation underestimates the error here.');
    steps.push({ label: 'Disparity at Z', latex: `d = \\frac{${tex(fPx)} \\times ${tex(B)}}{${tex(Z)}} = ${tex(d)}\\ \\text{px}` });
    return {
      results: [
        head,
        { label: 'Relative error ΔZ/Z', value: (dz / Z) * 100, unit: '%', kind: 'practical', precision: 4 },
        { label: 'Disparity at Z', value: d, unit: 'px', precision: 5 },
        { label: 'Focal length', value: fPx, unit: 'px', precision: 6 },
        { label: 'ΔZ at 2 × Z', value: 4 * dz, unit: 'mm', precision: 4 },
      ],
      steps,
      warnings,
    };
  },
  relatedModules: ['m20', 'm22'],
  references: [
    { title: 'Intel RealSense — Tuning depth cameras for best performance (depth RMS error formula)', url: 'https://dev.intelrealsense.com/docs/tuning-depth-cameras-for-best-performance', source: 'Intel' },
    { title: 'Hartley & Zisserman, Multiple View Geometry in Computer Vision (2nd ed.)', source: 'Cambridge University Press' },
  ],
};

export default def;
