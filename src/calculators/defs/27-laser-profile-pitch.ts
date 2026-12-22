import type { CalculatorDef } from '../types';
import { maxSpeedForPitch, profilePitch } from '@/lib/calc/laser';
import { SPEED_UNITS, speedFromMmPerS, speedToMmPerS } from '@/lib/calc/measurement';
import { tex } from '@/lib/calc/validate';

const def: CalculatorDef = {
  id: 'laser-profile-pitch',
  number: 27,
  title: 'Laser profile pitch',
  category: '3D',
  description: 'Spacing between consecutive laser-line profiles along the motion direction for a given scan speed and profile rate — or the maximum speed for a target pitch.',
  formula: '\\Delta y = \\frac{v}{f_p}',
  modeFormulas: { pitch: '\\Delta y = \\frac{v}{f_p}', speed: 'v_{max} = \\Delta y \\cdot f_p' },
  variables: [
    { symbol: 'Δy', latex: '\\Delta y', description: 'Profile pitch (sampling distance in the motion direction)', unit: 'mm' },
    { symbol: 'v', description: 'Relative speed between part and sensor', unit: 'mm/s' },
    { symbol: 'f_p', latex: 'f_p', description: 'Profile (scan) rate', unit: 'Hz' },
  ],
  assumptions: [
    'Constant speed; time-triggered profiles (use an encoder trigger for speed-independent pitch — see Profile sampling frequency).',
    'Each profile is integrated over its exposure; motion during exposure smears the profile along y (blur = v·t_exp).',
  ],
  practicalNotes: [
    'Robot paths accelerate and decelerate; with time triggering the pitch varies along the path. The figure here is for the programmed constant speed.',
    'The profiler\'s maximum rate usually depends on the height ROI (fewer rows → faster).',
  ],
  modes: [
    { id: 'pitch', label: 'Speed & rate → pitch' },
    { id: 'speed', label: 'Pitch & rate → max speed' },
  ],
  inputs: [
    { key: 'speed', label: 'Speed', default: 2500, min: 0, exclusiveMin: true, modes: ['pitch'] },
    { key: 'unit', label: 'Speed unit', type: 'select', default: 'mm/s', options: SPEED_UNITS.map((s) => ({ value: s.value, label: s.label })) },
    { key: 'rate', label: 'Profile rate', unit: 'Hz', default: 4000, min: 0, exclusiveMin: true },
    { key: 'pitch', label: 'Target pitch', unit: 'mm', default: 0.1, min: 0, exclusiveMin: true, modes: ['speed'] },
    { key: 'exp', label: 'Exposure per profile', unit: 'µs', default: 50, min: 0 },
  ],
  presets: [
    { name: 'Robot 2500 mm/s @ 4 kHz', mode: 'pitch', values: { speed: 2500, unit: 'mm/s', rate: 4000, exp: 50 } },
    { name: 'Robot 2500 mm/s @ 10 kHz', mode: 'pitch', values: { speed: 2500, unit: 'mm/s', rate: 10000, exp: 20 } },
    { name: 'Conveyor 30 m/min @ 2 kHz', mode: 'pitch', values: { speed: 30, unit: 'm/min', rate: 2000, exp: 100 } },
    { name: '0.1 mm pitch @ 4 kHz → max speed', mode: 'speed', values: { pitch: 0.1, rate: 4000, unit: 'mm/s', exp: 50 } },
  ],
  compute(v, mode) {
    const unit = v.unit as string;
    const rate = v.rate as number;
    const expS = (v.exp as number) * 1e-6;
    const warnings: string[] = [];
    if (expS > 1 / rate) warnings.push('Exposure is longer than the profile period — the profiler cannot run at this rate with this exposure.');
    if (mode === 'speed') {
      const p = v.pitch as number;
      const vmax = maxSpeedForPitch(p, rate);
      return {
        results: [
          { label: 'Max speed', value: speedFromMmPerS(vmax, unit), unit, kind: 'theoretical', highlight: true, precision: 5 },
          { label: 'Max speed (mm/s)', value: vmax, unit: 'mm/s', precision: 5 },
          { label: 'Smear during exposure at v_max', value: vmax * expS * 1000, unit: 'µm', precision: 4 },
        ],
        steps: [{ label: 'Max speed', latex: `v_{max} = ${tex(p)} \\times ${tex(rate)} = ${tex(vmax)}\\ \\text{mm/s}` }],
        warnings,
      };
    }
    const vMm = speedToMmPerS(v.speed as number, unit);
    const p = profilePitch(vMm, rate);
    const smear = vMm * expS;
    if (smear > p * 0.5) warnings.push('Smear during exposure exceeds half the pitch — profiles overlap/blur in the motion direction.');
    return {
      results: [
        { label: 'Profile pitch', value: p, unit: 'mm', kind: 'theoretical', highlight: true, precision: 5 },
        { label: 'Profile pitch (µm)', value: p * 1000, unit: 'µm', precision: 5 },
        { label: 'Profiles per mm', value: 1 / p, unit: '1/mm', precision: 5 },
        { label: 'Profile period', value: 1e6 / rate, unit: 'µs', precision: 5 },
        { label: 'Smear during exposure', value: smear * 1000, unit: 'µm', kind: 'practical', precision: 4 },
        { label: 'Profiles per 100 mm', value: 100 / p, precision: 5 },
      ],
      steps: [
        { label: 'Speed', latex: `v = ${tex(v.speed as number)}\\ \\text{${unit}} = ${tex(vMm)}\\ \\text{mm/s}` },
        { label: 'Pitch', latex: `\\Delta y = \\frac{${tex(vMm)}}{${tex(rate)}} = ${tex(p, 5)}\\ \\text{mm}` },
        { label: 'Smear', latex: `${tex(vMm)} \\times ${tex(expS)} = ${tex(smear * 1000, 4)}\\ \\mu\\text{m}` },
      ],
      warnings,
    };
  },
  relatedModules: ['m21', 'm22', 'm25'],
  references: [{ title: 'LMI / Teledyne / Keyence laser profiler manuals — scan rate vs ROI (consult the specific datasheet)', source: 'Vendor documentation' }],
};

export default def;
