import type { CalculatorDef } from '../types';
import { samplingCapability, spatialSampling } from '@/lib/calc/measurement';
import { tex } from '@/lib/calc/validate';

const def: CalculatorDef = {
  id: 'spatial-sampling',
  number: 23,
  title: 'Spatial sampling & resolution',
  category: 'Measurement',
  description: 'Required camera resolution from the smallest feature to DETECT (pixels per feature) and the tolerance to MEASURE (tolerance-to-resolution ratio with sub-pixel precision) — or what an existing setup supports.',
  formula: 'N_{det} = \\left\\lceil \\frac{\\mathrm{FOV}\\cdot n_f}{d_{min}} \\right\\rceil, \\qquad N_{meas} = \\left\\lceil \\frac{\\mathrm{FOV}\\cdot R}{T \\cdot p_{sub}} \\right\\rceil, \\qquad N = \\max(N_{det}, N_{meas})',
  modeFormulas: {
    capability: 'k = \\frac{\\mathrm{FOV}}{N}, \\qquad d_{min} = n_f\\,k, \\qquad T_{min} = R\\,p_{sub}\\,k',
  },
  variables: [
    { symbol: 'FOV', latex: '\\mathrm{FOV}', description: 'Field of view along the axis', unit: 'mm' },
    { symbol: 'd_min', latex: 'd_{min}', description: 'Smallest feature to detect', unit: 'mm' },
    { symbol: 'n_f', latex: 'n_f', description: 'Pixels across the smallest feature (≥ 2 Nyquist; 3–4 robust detection)', unit: 'px' },
    { symbol: 'T', description: 'Tolerance band to verify', unit: 'mm' },
    { symbol: 'R', description: 'Tolerance-to-resolution ratio (rule of thumb 10:1)', unit: '–' },
    { symbol: 'p_sub', latex: 'p_{sub}', description: 'Repeatable edge precision (1 = whole pixel, 0.1 = 1/10 px)', unit: 'px' },
    { symbol: 'k', description: 'Object pixel size', unit: 'mm/px' },
  ],
  assumptions: [
    'Rules of thumb, not standards: ≥ 2 px per feature is the Nyquist minimum; 3–4 px gives reliable detection with real optics and noise.',
    'Measurement resolution = T/R; sub-pixel precision p_sub < 1 is only achievable with good contrast, optics (MTF) and calibration — assume 1 px unless validated.',
    'Sampling ≠ accuracy: this sizes the sampling grid only. Accuracy is limited by calibration, optics and the uncertainty budget.',
  ],
  practicalNotes: [
    'Theoretical: the minimum pixel count. Practical: pick the next standard sensor size with margin (e.g. +20 %) and verify with a gauge R&R study.',
    'The optics must resolve the chosen pixel size — a lens with insufficient MTF at the sensor Nyquist frequency wastes the extra pixels.',
  ],
  modes: [
    { id: 'requirement', label: 'Requirement → pixels' },
    { id: 'capability', label: 'Setup → capability' },
  ],
  inputs: [
    { key: 'fov', label: 'Field of view', unit: 'mm', default: 15, min: 0, exclusiveMin: true },
    { key: 'pixels', label: 'Pixels along axis', unit: 'px', default: 2048, min: 1, integer: true, modes: ['capability'] },
    { key: 'feature', label: 'Smallest feature', unit: 'mm', default: 0.05, min: 0, exclusiveMin: true, modes: ['requirement'] },
    { key: 'nf', label: 'Pixels per feature', unit: 'px', default: 3, min: 0, exclusiveMin: true },
    { key: 'tol', label: 'Tolerance', unit: 'mm', default: 0.1, min: 0, exclusiveMin: true, modes: ['requirement'] },
    { key: 'ratio', label: 'Tolerance : resolution ratio', default: 10, min: 0, exclusiveMin: true },
    { key: 'sub', label: 'Edge precision', unit: 'px', default: 1, min: 0, exclusiveMin: true, help: '1 = whole pixel; 0.1 = validated sub-pixel' },
  ],
  presets: [
    { name: 'FOV 15 mm, 50 µm defect, ±0.05 mm tol', mode: 'requirement', values: { fov: 15, feature: 0.05, nf: 3, tol: 0.1, ratio: 10, sub: 1 } },
    { name: 'Same with 0.25 px sub-pixel', mode: 'requirement', values: { fov: 15, feature: 0.05, nf: 3, tol: 0.1, ratio: 10, sub: 0.25 } },
    { name: 'Capability: 15 mm on 2048 px', mode: 'capability', values: { fov: 15, pixels: 2048, nf: 3, ratio: 10, sub: 1 } },
    { name: 'Capability: 15 mm on 1000 px, 0.2 px edges', mode: 'capability', values: { fov: 15, pixels: 1000, nf: 3, ratio: 10, sub: 0.2 } },
  ],
  compute(v, mode) {
    const fov = v.fov as number;
    const nf = v.nf as number;
    const R = v.ratio as number;
    const sub = v.sub as number;
    const warnings: string[] = [];
    if (nf < 2) warnings.push('Fewer than 2 px per feature violates the Nyquist sampling criterion — the feature may be missed or aliased.');
    if (sub < 0.1) warnings.push('Edge precision below 0.1 px is rarely achieved repeatably in industrial conditions — validate before relying on it.');
    if (mode === 'capability') {
      const px = v.pixels as number;
      const c = samplingCapability(fov, px, nf, R, sub);
      return {
        results: [
          { label: 'Pixel size', value: c.mmPerPx * 1000, unit: 'µm/px', kind: 'theoretical', highlight: true, precision: 5 },
          { label: 'Smallest detectable feature', value: c.minFeatureMm, unit: 'mm', kind: 'practical', highlight: true, precision: 4 },
          { label: 'Smallest verifiable tolerance', value: c.minToleranceMm, unit: 'mm', kind: 'practical', precision: 4 },
        ],
        steps: [
          { label: 'Pixel size', latex: `k = \\frac{${tex(fov)}}{${tex(px)}} = ${tex(c.mmPerPx, 5)}\\ \\text{mm/px}` },
          { label: 'Feature', latex: `d_{min} = ${tex(nf)} \\times ${tex(c.mmPerPx, 5)} = ${tex(c.minFeatureMm, 4)}\\ \\text{mm}` },
          { label: 'Tolerance', latex: `T_{min} = ${tex(R)} \\times ${tex(sub)} \\times ${tex(c.mmPerPx, 5)} = ${tex(c.minToleranceMm, 4)}\\ \\text{mm}` },
        ],
        warnings,
      };
    }
    const feature = v.feature as number;
    const tol = v.tol as number;
    const r = spatialSampling({ fovMm: fov, featureMm: feature, pxPerFeature: nf, toleranceMm: tol, ratio: R, subpixelPx: sub });
    if (r.requiredPixels > 16384) warnings.push('More than 16k pixels along one axis — consider a smaller FOV per camera, multiple cameras or a line-scan camera.');
    return {
      results: [
        { label: 'Required pixels along axis', value: r.requiredPixels, unit: 'px', kind: 'theoretical', highlight: true, precision: 12 },
        { label: 'Governed by', value: r.governedBy },
        { label: 'Required pixel size', value: r.requiredMmPerPx * 1000, unit: 'µm/px', precision: 5 },
        { label: 'Detection: pixels', value: r.detectionPixels, unit: 'px', precision: 12 },
        { label: 'Measurement: pixels', value: r.measurementPixels, unit: 'px', precision: 12 },
        { label: 'Measurement resolution T/R', value: r.measurementResolutionMm * 1000, unit: 'µm', precision: 5 },
        { label: 'Square-FOV sensor', value: (r.requiredPixels ** 2) / 1e6, unit: 'MP', kind: 'practical', precision: 4 },
      ],
      steps: [
        { label: 'Detection', latex: `k_{det} = \\frac{${tex(feature)}}{${tex(nf)}} = ${tex(r.detectionMmPerPx, 5)}\\ \\text{mm/px} \\Rightarrow N_{det} = \\left\\lceil \\frac{${tex(fov)}}{${tex(r.detectionMmPerPx, 5)}} \\right\\rceil = ${r.detectionPixels}` },
        { label: 'Measurement', latex: `k_{meas} = \\frac{${tex(tol)} / ${tex(R)}}{${tex(sub)}} = ${tex(r.measurementMmPerPx, 5)}\\ \\text{mm/px} \\Rightarrow N_{meas} = ${r.measurementPixels}` },
        { label: 'Governing', latex: `N = \\max(${r.detectionPixels}, ${r.measurementPixels}) = ${r.requiredPixels}\\ \\text{px}` },
      ],
      warnings,
    };
  },
  relatedModules: ['m05', 'm24', 'm25'],
  references: [
    { title: 'JCGM 100:2008 (GUM) — Evaluation of measurement data', url: 'https://www.bipm.org/en/committees/jc/jcgm/publications', source: 'BIPM' },
    { title: 'AIAG Measurement Systems Analysis (MSA) Reference Manual — 10:1 rule', source: 'AIAG' },
  ],
};

export default def;
