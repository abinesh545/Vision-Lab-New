import type { CalculatorDef } from '../types';
import { maxExposureForBlur, maxSpeedForBlur, motionBlur, speedToMmPerS, SPEED_UNITS } from '@/lib/calc/measurement';
import { tex } from '@/lib/calc/validate';

const def: CalculatorDef = {
  id: 'motion-blur',
  number: 24,
  title: 'Motion blur',
  category: 'Acquisition',
  description: 'Blur caused by object motion during the exposure, in mm and pixels — or the longest exposure / highest speed for an allowed blur.',
  formula: 'b_{mm} = v \\cdot t_{exp}, \\qquad b_{px} = \\frac{v \\cdot t_{exp}}{k}',
  modeFormulas: {
    blur: 'b_{px} = \\frac{v \\cdot t_{exp}}{k}',
    exposure: 't_{exp,max} = \\frac{b_{px,max} \\cdot k}{v}',
    speed: 'v_{max} = \\frac{b_{px,max} \\cdot k}{t_{exp}}',
  },
  variables: [
    { symbol: 'v', description: 'Object speed relative to the camera', unit: 'mm/s' },
    { symbol: 't_exp', latex: 't_{exp}', description: 'Exposure time (or strobe pulse width if shorter)', unit: 's' },
    { symbol: 'k', description: 'Object pixel size', unit: 'mm/px' },
    { symbol: 'b', description: 'Blur length', unit: 'mm / px' },
  ],
  assumptions: [
    'Constant speed, motion parallel to the image plane, global shutter.',
    'With strobed illumination in a dark enclosure, the effective exposure is the light pulse width.',
    'Rolling-shutter sensors additionally skew moving objects (not modelled).',
  ],
  practicalNotes: [
    'Common targets: < 1 px blur for measurement, < 0.5 px for sub-pixel edge work, up to 2 px for coarse presence detection.',
    'Shorter exposure needs more light or gain (noise) — check the illumination budget.',
  ],
  modes: [
    { id: 'blur', label: 'Exposure → blur' },
    { id: 'exposure', label: 'Allowed blur → max exposure' },
    { id: 'speed', label: 'Allowed blur → max speed' },
  ],
  inputs: [
    { key: 'speed', label: 'Speed', default: 2500, min: 0, exclusiveMin: true, modes: ['blur', 'exposure'] },
    { key: 'unit', label: 'Speed unit', type: 'select', default: 'mm/s', options: SPEED_UNITS.map((s) => ({ value: s.value, label: s.label })) },
    { key: 'exp', label: 'Exposure time', unit: 'µs', default: 100, min: 0, exclusiveMin: true, modes: ['blur', 'speed'] },
    { key: 'k', label: 'Object pixel size', unit: 'µm/px', default: 7.324, min: 0, exclusiveMin: true, help: '15 mm / 2048 px = 7.324 µm/px' },
    { key: 'allowed', label: 'Allowed blur', unit: 'px', default: 1, min: 0, exclusiveMin: true, modes: ['exposure', 'speed'] },
  ],
  presets: [
    { name: 'Robot 2500 mm/s, 100 µs, 15 mm / 2048 px', mode: 'blur', values: { speed: 2500, unit: 'mm/s', exp: 100, k: 7.324 } },
    { name: 'Robot 2500 mm/s → exposure for 1 px', mode: 'exposure', values: { speed: 2500, unit: 'mm/s', k: 7.324, allowed: 1 } },
    { name: 'Conveyor 60 m/min, 0.1 mm/px, 0.5 px', mode: 'exposure', values: { speed: 60, unit: 'm/min', k: 100, allowed: 0.5 } },
    { name: 'Max speed at 20 µs, 1 px', mode: 'speed', values: { unit: 'm/s', exp: 20, k: 7.324, allowed: 1 } },
  ],
  compute(v, mode) {
    const unit = v.unit as string;
    const kMm = (v.k as number) / 1000;
    const warnings: string[] = [];
    if (mode === 'speed') {
      const t = (v.exp as number) * 1e-6;
      const vmax = maxSpeedForBlur(t, v.allowed as number, kMm);
      return {
        results: [
          { label: 'Max speed', value: vmax, unit: 'mm/s', kind: 'theoretical', highlight: true, precision: 5 },
          { label: 'Max speed (m/s)', value: vmax / 1000, unit: 'm/s', precision: 5 },
          { label: 'Max speed (m/min)', value: (vmax * 60) / 1000, unit: 'm/min', precision: 5 },
        ],
        steps: [{ label: 'Max speed', latex: `v_{max} = \\frac{${tex(v.allowed as number)} \\times ${tex(kMm)}}{${tex(t)}} = ${tex(vmax, 5)}\\ \\text{mm/s}` }],
      };
    }
    const vMm = speedToMmPerS(v.speed as number, unit);
    if (mode === 'exposure') {
      const t = maxExposureForBlur(vMm, v.allowed as number, kMm);
      if (t < 5e-6) warnings.push('Exposure below ~5 µs: most cameras cannot expose this short — use a strobe/flash pulse with high-power LEDs.');
      return {
        results: [
          { label: 'Max exposure', value: t * 1e6, unit: 'µs', kind: 'theoretical', highlight: true, precision: 5 },
          { label: 'Speed', value: vMm, unit: 'mm/s', precision: 6 },
        ],
        steps: [
          { label: 'Speed', latex: `v = ${tex(v.speed as number)}\\ \\text{${unit}} = ${tex(vMm)}\\ \\text{mm/s}` },
          { label: 'Max exposure', latex: `t_{max} = \\frac{${tex(v.allowed as number)} \\times ${tex(kMm)}}{${tex(vMm)}} = ${tex(t * 1e6, 5)}\\ \\mu\\text{s}` },
        ],
        warnings,
      };
    }
    const t = (v.exp as number) * 1e-6;
    const b = motionBlur(vMm, t, kMm);
    if (b.blurPx > 1) warnings.push(`Blur of ${b.blurPx.toFixed(2)} px exceeds 1 px — edges will smear; shorten the exposure or strobe the light.`);
    return {
      results: [
        { label: 'Blur', value: b.blurPx, unit: 'px', kind: 'theoretical', highlight: true, precision: 4 },
        { label: 'Blur length', value: b.blurMm * 1000, unit: 'µm', precision: 5 },
        { label: 'Exposure for 1 px blur', value: maxExposureForBlur(vMm, 1, kMm) * 1e6, unit: 'µs', kind: 'practical', precision: 4 },
      ],
      steps: [
        { label: 'Speed', latex: `v = ${tex(v.speed as number)}\\ \\text{${unit}} = ${tex(vMm)}\\ \\text{mm/s}` },
        { label: 'Blur (mm)', latex: `b = ${tex(vMm)} \\times ${tex(t)} = ${tex(b.blurMm)}\\ \\text{mm}` },
        { label: 'Blur (px)', latex: `b_{px} = \\frac{${tex(b.blurMm)}}{${tex(kMm)}} = ${tex(b.blurPx, 4)}\\ \\text{px}` },
      ],
      warnings,
    };
  },
  relatedModules: ['m14', 'm02', 'm25'],
  references: [{ title: 'Edmund Optics — Imaging Electronics 101: Camera exposure & motion blur', url: 'https://www.edmundoptics.com/knowledge-center/application-notes/imaging/imaging-electronics-101-understanding-camera-sensors-for-machine-vision-applications/', source: 'Edmund Optics' }],
};

export default def;
