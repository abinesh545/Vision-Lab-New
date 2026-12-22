import type { CalculatorDef } from '../types';
import { encoderTrigger, requiredProfileRate, type DividerRounding } from '@/lib/calc/laser';
import { SPEED_UNITS, speedToMmPerS } from '@/lib/calc/measurement';
import { tex } from '@/lib/calc/validate';

const def: CalculatorDef = {
  id: 'profile-sampling-frequency',
  number: 28,
  title: 'Profile sampling frequency',
  category: '3D',
  description: 'Profile rate needed for a target pitch at a given speed, and the encoder-trigger divider that produces it (with the pitch actually achieved).',
  formula: 'f_p = \\frac{v}{\\Delta y}, \\qquad D = \\operatorname{rnd}\\!\\left(\\Delta y \\cdot n_{enc} \\cdot e\\right), \\qquad \\Delta y_{act} = \\frac{D}{n_{enc}\\, e}',
  modeFormulas: {
    rate: 'f_p = \\frac{v}{\\Delta y}',
    encoder: 'D = \\operatorname{rnd}(\\Delta y\\, n_{enc}\\, e), \\quad \\Delta y_{act} = \\frac{D}{n_{enc} e}, \\quad f_p = \\frac{v}{\\Delta y_{act}}',
  },
  variables: [
    { symbol: 'f_p', latex: 'f_p', description: 'Required profile rate', unit: 'Hz' },
    { symbol: 'v', description: 'Speed', unit: 'mm/s' },
    { symbol: 'Δy', latex: '\\Delta y', description: 'Target pitch', unit: 'mm' },
    { symbol: 'n_enc', latex: 'n_{enc}', description: 'Encoder signal periods per mm (lines/mm on channel A)', unit: '1/mm' },
    { symbol: 'e', description: 'Edge evaluation: ×1 (A rising), ×2 (A both edges), ×4 (quadrature)', unit: '–' },
    { symbol: 'D', description: 'Integer trigger divider (counts per profile)', unit: 'counts' },
  ],
  assumptions: [
    'Encoder triggering makes the pitch independent of speed; the divider must be an integer, so the achieved pitch is quantised to 1/(n_enc·e).',
    'The profiler must sustain f_p at the maximum speed with the chosen ROI and exposure.',
  ],
  practicalNotes: [
    'Check the encoder input frequency limit of the profiler/trigger module against the count rate at maximum speed.',
    'Rotary encoders on rollers: n_enc = PPR / (π · roller diameter); slip makes this approximate.',
  ],
  modes: [
    { id: 'rate', label: 'Time trigger: rate' },
    { id: 'encoder', label: 'Encoder trigger: divider' },
  ],
  inputs: [
    { key: 'speed', label: 'Speed', default: 2500, min: 0, exclusiveMin: true },
    { key: 'unit', label: 'Speed unit', type: 'select', default: 'mm/s', options: SPEED_UNITS.map((s) => ({ value: s.value, label: s.label })) },
    { key: 'pitch', label: 'Target pitch', unit: 'mm', default: 0.5, min: 0, exclusiveMin: true },
    { key: 'maxRate', label: 'Profiler max rate (datasheet, ROI)', unit: 'Hz', default: 10000, min: 0, exclusiveMin: true },
    { key: 'ppmm', label: 'Encoder periods per mm', unit: '1/mm', default: 10, min: 0, exclusiveMin: true, modes: ['encoder'] },
    { key: 'edges', label: 'Edge evaluation', type: 'select', default: '4', options: [{ value: '1', label: '×1 (A rising)' }, { value: '2', label: '×2 (A both edges)' }, { value: '4', label: '×4 (quadrature)' }], modes: ['encoder'] },
    { key: 'rounding', label: 'Divider rounding', type: 'select', default: 'round', options: [{ value: 'round', label: 'Nearest' }, { value: 'floor', label: 'Down (finer pitch)' }, { value: 'ceil', label: 'Up (coarser pitch)' }], modes: ['encoder'] },
  ],
  presets: [
    { name: 'Robot 2500 mm/s, 0.5 mm pitch', mode: 'rate', values: { speed: 2500, unit: 'mm/s', pitch: 0.5, maxRate: 10000 } },
    { name: 'Robot 2500 mm/s, 0.1 mm pitch', mode: 'rate', values: { speed: 2500, unit: 'mm/s', pitch: 0.1, maxRate: 10000 } },
    { name: 'Conveyor 30 m/min, encoder 10 /mm ×4, 0.3 mm', mode: 'encoder', values: { speed: 30, unit: 'm/min', pitch: 0.3, ppmm: 10, edges: '4', rounding: 'round', maxRate: 5000 } },
    { name: 'Encoder 5 /mm ×2, 0.25 mm (quantised to 0.3 mm)', mode: 'encoder', values: { speed: 500, unit: 'mm/s', pitch: 0.25, ppmm: 5, edges: '2', rounding: 'round', maxRate: 5000 } },
  ],
  compute(v, mode) {
    const unit = v.unit as string;
    const vMm = speedToMmPerS(v.speed as number, unit);
    const pitch = v.pitch as number;
    const maxRate = v.maxRate as number;
    const warnings: string[] = [];
    if (mode === 'encoder') {
      const r = encoderTrigger({ speedMmPerS: vMm, targetPitchMm: pitch, pulsesPerMm: v.ppmm as number, edgeMultiplier: Number(v.edges), rounding: v.rounding as DividerRounding });
      if (Math.abs(r.actualPitchMm - pitch) > 1e-9) warnings.push(`Divider quantisation: achieved pitch ${r.actualPitchMm.toFixed(4)} mm instead of ${pitch} mm.`);
      if (r.profileRateHz > maxRate) warnings.push(`Required ${r.profileRateHz.toFixed(0)} Hz exceeds the profiler maximum ${maxRate} Hz — profiles will be skipped (overtrigger).`);
      return {
        results: [
          { label: 'Trigger divider', value: r.divider, unit: 'counts', kind: 'practical', highlight: true },
          { label: 'Achieved pitch', value: r.actualPitchMm, unit: 'mm', kind: 'practical', precision: 5 },
          { label: 'Profile rate at this speed', value: r.profileRateHz, unit: 'Hz', precision: 5 },
          { label: 'Counts per mm', value: r.countsPerMm, unit: '1/mm' },
          { label: 'Finest possible pitch', value: r.minPitchMm, unit: 'mm', precision: 4 },
          { label: 'Encoder A frequency', value: r.encoderFreqHz / 1000, unit: 'kHz', precision: 5 },
          { label: 'Count rate after ×e', value: r.countRateHz / 1000, unit: 'kHz', precision: 5 },
        ],
        steps: [
          { label: 'Counts per mm', latex: `n_{enc}\\, e = ${tex(v.ppmm as number)} \\times ${v.edges} = ${tex(r.countsPerMm)}` },
          { label: 'Divider', latex: `D = \\operatorname{${v.rounding}}(${tex(pitch)} \\times ${tex(r.countsPerMm)}) = \\operatorname{${v.rounding}}(${tex(r.idealDivider)}) = ${r.divider}` },
          { label: 'Achieved pitch', latex: `\\Delta y_{act} = \\frac{${r.divider}}{${tex(r.countsPerMm)}} = ${tex(r.actualPitchMm, 5)}\\ \\text{mm}` },
          { label: 'Rate', latex: `f_p = \\frac{${tex(vMm)}}{${tex(r.actualPitchMm, 5)}} = ${tex(r.profileRateHz, 5)}\\ \\text{Hz}` },
        ],
        warnings,
      };
    }
    const f = requiredProfileRate(vMm, pitch);
    if (f > maxRate) warnings.push(`Required ${f.toFixed(0)} Hz exceeds the profiler maximum ${maxRate} Hz — reduce speed, accept a coarser pitch (${(vMm / maxRate).toFixed(3)} mm) or shrink the ROI.`);
    return {
      results: [
        { label: 'Required profile rate', value: f, unit: 'Hz', kind: 'theoretical', highlight: true, precision: 5 },
        { label: 'Profile period', value: 1e6 / f, unit: 'µs', precision: 5 },
        { label: 'Profiler utilisation', value: (f / maxRate) * 100, unit: '%', kind: 'practical', precision: 4 },
        { label: 'Finest pitch at max rate', value: vMm / maxRate, unit: 'mm', precision: 4 },
      ],
      steps: [
        { label: 'Speed', latex: `v = ${tex(v.speed as number)}\\ \\text{${unit}} = ${tex(vMm)}\\ \\text{mm/s}` },
        { label: 'Rate', latex: `f_p = \\frac{${tex(vMm)}}{${tex(pitch)}} = ${tex(f, 5)}\\ \\text{Hz}` },
      ],
      warnings,
    };
  },
  relatedModules: ['m21', 'm23', 'm25'],
  references: [{ title: 'Heidenhain — Encoders for servo drives: signal periods and interpolation', url: 'https://www.heidenhain.com/', source: 'HEIDENHAIN' }],
};

export default def;
