import type { CalculatorDef } from '../types';
import { depthFromDisparity, depthUncertainty, disparityFromDepth } from '@/lib/calc/stereo';
import { D405_NOTE, FOCAL_INPUTS, stereoFocalPx } from '@/lib/calc/stereoInputs';
import { tex } from '@/lib/calc/validate';

const def: CalculatorDef = {
  id: 'stereo-depth',
  number: 25,
  title: 'Stereo depth from disparity',
  category: '3D',
  description: 'Depth from disparity for a rectified stereo pair, with the focal length in pixels derived from f (mm) + pixel pitch, a calibrated f_px, or the horizontal FOV — and the reverse: disparity at a given depth.',
  formula: 'Z = \\frac{f_{px} \\cdot B}{d}, \\qquad f_{px} = \\frac{f_{mm}}{p}',
  modeFormulas: { depth: 'Z = \\frac{f_{px} \\cdot B}{d}', disparity: 'd = \\frac{f_{px} \\cdot B}{Z}' },
  variables: [
    { symbol: 'Z', description: 'Depth along the optical axis', unit: 'mm' },
    { symbol: 'f_px', latex: 'f_{px}', description: 'Focal length in pixels', unit: 'px' },
    { symbol: 'B', description: 'Baseline between the optical centres', unit: 'mm' },
    { symbol: 'd', description: 'Disparity x_L − x_R', unit: 'px' },
    { symbol: 'p', description: 'Pixel pitch', unit: 'µm' },
  ],
  assumptions: [
    'Rectified, parallel-axis pinhole cameras with identical f_px (after calibration and rectification).',
    'Z has the unit of B. Disparity is measured on the rectified image (after any binning/scaling, f_px scales with it).',
  ],
  practicalNotes: [
    'Depth is inversely proportional to disparity: resolution degrades with Z² — see Stereo depth uncertainty.',
    'The minimum depth is limited by the matcher\'s maximum disparity search range.',
  ],
  modes: [
    { id: 'depth', label: 'Disparity → depth' },
    { id: 'disparity', label: 'Depth → disparity' },
  ],
  inputs: [
    ...FOCAL_INPUTS,
    { key: 'baseline', label: 'Baseline B', unit: 'mm', default: 50, min: 0, exclusiveMin: true },
    { key: 'd', label: 'Disparity d', unit: 'px', default: 87, min: 0, exclusiveMin: true, modes: ['depth'] },
    { key: 'z', label: 'Depth Z', unit: 'mm', default: 1000, min: 0, exclusiveMin: true, modes: ['disparity'] },
  ],
  presets: [
    { name: '6 mm, 3.45 µm, B 50 mm, d 87 px', mode: 'depth', values: { fsrc: 'mm', fmm: 6, pitch: 3.45, baseline: 50, d: 87 } },
    { name: 'D405-like: 87° HFOV, 1280 px, B 18 mm*, Z 70 mm', description: D405_NOTE, mode: 'disparity', values: { fsrc: 'hfov', hfov: 87, width: 1280, baseline: 18, z: 70 } },
    { name: 'Calibrated f = 1400 px, B 120 mm, Z 2 m', mode: 'disparity', values: { fsrc: 'px', fpx: 1400, baseline: 120, z: 2000 } },
  ],
  compute(v, mode) {
    const { fPx, how } = stereoFocalPx(v);
    const B = v.baseline as number;
    let Z: number;
    let d: number;
    const steps = [{ label: 'Focal length in pixels', latex: how }];
    if (mode === 'disparity') {
      Z = v.z as number;
      d = disparityFromDepth(fPx, B, Z);
      steps.push({ label: 'Disparity', latex: `d = \\frac{${tex(fPx)} \\times ${tex(B)}}{${tex(Z)}} = ${tex(d)}\\ \\text{px}` });
    } else {
      d = v.d as number;
      Z = depthFromDisparity(fPx, B, d);
      steps.push({ label: 'Depth', latex: `Z = \\frac{${tex(fPx)} \\times ${tex(B)}}{${tex(d)}} = ${tex(Z)}\\ \\text{mm}` });
    }
    const dz1 = depthUncertainty(fPx, B, Z, 1);
    const warnings: string[] = [];
    if (d < 1) warnings.push('Disparity below 1 px: depth is essentially unmeasurable at this range (beyond the useful stereo range).');

    return {
      results: [
        mode === 'disparity'
          ? { label: 'Disparity', value: d, unit: 'px', kind: 'theoretical', highlight: true, precision: 5 }
          : { label: 'Depth Z', value: Z, unit: 'mm', kind: 'theoretical', highlight: true, precision: 5 },
        { label: 'Focal length', value: fPx, unit: 'px', precision: 6 },
        { label: 'Depth step for 1 px disparity change', value: dz1, unit: 'mm', kind: 'practical', precision: 4 },
        { label: 'f·B constant', value: fPx * B, unit: 'px·mm', precision: 6 },
      ],
      steps,
      warnings,
    };
  },
  relatedModules: ['m20', 'm22', 'm03'],
  references: [
    { title: 'Hartley & Zisserman, Multiple View Geometry in Computer Vision (2nd ed.)', source: 'Cambridge University Press' },
    { title: 'OpenCV — Depth Map from Stereo Images', url: 'https://docs.opencv.org/4.x/dd/d53/tutorial_py_depthmap.html', source: 'OpenCV' },
  ],
};

export default def;
