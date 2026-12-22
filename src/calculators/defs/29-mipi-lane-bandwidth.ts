import type { CalculatorDef } from '../types';
import { DPHY_VERSIONS, laneRateRequired, lanesRequired, mipiDemand, mipiMaxFps } from '@/lib/calc/mipi';
import { tex } from '@/lib/calc/validate';
import { formatBitRate } from '@/lib/units';

const BPP_OPTIONS = [
  { value: '8', label: 'RAW8 (8 bit)' },
  { value: '10', label: 'RAW10 (10 bit)' },
  { value: '12', label: 'RAW12 (12 bit)' },
  { value: '14', label: 'RAW14 (14 bit)' },
  { value: '16', label: 'YUV422 8-bit / RAW16 (16 bit)' },
  { value: '24', label: 'RGB888 (24 bit)' },
];

const def: CalculatorDef = {
  id: 'mipi-lane-bandwidth',
  number: 29,
  title: 'MIPI CSI-2 lane bandwidth',
  category: 'Interfaces',
  description: 'D-PHY lane budget for a MIPI CSI-2 sensor: required aggregate bit rate including blanking/protocol overhead, number of lanes for a given lane rate, required lane rate for a given lane count, or the maximum frame rate.',
  formula: 'R = W \\cdot H \\cdot b \\cdot f \\cdot (1 + o), \\qquad N_{lanes} = \\left\\lceil \\frac{R}{r_{lane}} \\right\\rceil',
  modeFormulas: {
    lanes: 'N_{lanes} = \\left\\lceil \\frac{W H b f (1+o)}{r_{lane}} \\right\\rceil',
    rate: 'r_{lane} = \\frac{W H b f (1+o)}{N_{lanes}}',
    fps: 'f_{max} = \\frac{N_{lanes} \\cdot r_{lane}}{W H b (1+o)}',
  },
  variables: [
    { symbol: 'W, H', description: 'Active width and height', unit: 'px' },
    { symbol: 'b', description: 'Bits per pixel of the CSI-2 data type', unit: 'bit' },
    { symbol: 'f', description: 'Frame rate', unit: 'fps' },
    { symbol: 'o', description: 'Overhead: horizontal/vertical blanking, packet header/footer, LP↔HS transitions', unit: '%' },
    { symbol: 'r_lane', latex: 'r_{lane}', description: 'D-PHY HS bit rate per data lane', unit: 'bit/s' },
    { symbol: 'N_lanes', latex: 'N_{lanes}', description: 'Data lanes (1, 2, 4; some SoCs 8)', unit: '–' },
  ],
  assumptions: [
    'D-PHY: no line coding in HS mode, so the lane bit rate carries payload bits directly (C-PHY uses 3-wire symbols and differs).',
    'Overhead lumps blanking and packet overhead into one percentage (typ. 10–25 %, ESTIMATE). Check the sensor\'s line length (HTS) and frame length (VTS) registers for the exact value.',
    `D-PHY version limits used for warnings: ${DPHY_VERSIONS.map((d) => `${d.id} ≤ ${d.maxLaneBitsPerS / 1e9} Gbit/s/lane`).join(', ')}.`,
  ],
  practicalNotes: [
    'The sensor PLL sets the lane rate in discrete steps; the receiver (SoC/ISP) has its own per-lane and aggregate limits that are often lower than the PHY spec.',
    'Theoretical rates ignore the receiver\'s memory bandwidth and ISP pixel-rate limit, which frequently become the real bottleneck.',
  ],
  modes: [
    { id: 'lanes', label: 'Lanes needed' },
    { id: 'rate', label: 'Lane rate needed' },
    { id: 'fps', label: 'Max frame rate' },
  ],
  inputs: [
    { key: 'width', label: 'Width', unit: 'px', default: 1920, min: 1, integer: true },
    { key: 'height', label: 'Height', unit: 'px', default: 1080, min: 1, integer: true },
    { key: 'bpp', label: 'Data type', type: 'select', default: '10', options: BPP_OPTIONS },
    { key: 'fps', label: 'Frame rate', unit: 'fps', default: 60, min: 0, exclusiveMin: true, modes: ['lanes', 'rate'] },
    { key: 'overhead', label: 'Blanking + protocol overhead', unit: '%', default: 20, min: 0 },
    { key: 'laneRate', label: 'Lane rate', unit: 'Gbit/s', default: 1.5, min: 0, exclusiveMin: true, modes: ['lanes', 'fps'] },
    { key: 'lanes', label: 'Lanes', default: 4, min: 1, max: 16, integer: true, modes: ['rate', 'fps'] },
  ],
  presets: [
    { name: '1080p60 RAW10 @ 1.5 Gbit/s lanes', mode: 'lanes', values: { width: 1920, height: 1080, bpp: '10', fps: 60, overhead: 20, laneRate: 1.5 } },
    { name: '1600 × 720 RAW8 @ 120 fps, 2 lanes', mode: 'rate', values: { width: 1600, height: 720, bpp: '8', fps: 120, overhead: 20, lanes: 2 } },
    { name: '5 MP RAW12, 4 × 2.5 Gbit/s → max fps', mode: 'fps', values: { width: 2448, height: 2048, bpp: '12', overhead: 15, lanes: 4, laneRate: 2.5 } },
    { name: '4K30 RAW12 @ 1 Gbit/s lanes', mode: 'lanes', values: { width: 3840, height: 2160, bpp: '12', fps: 30, overhead: 20, laneRate: 1 } },
  ],
  compute(v, mode) {
    const w = v.width as number;
    const h = v.height as number;
    const b = Number(v.bpp);
    const oh = v.overhead as number;
    const laneBps = (v.laneRate as number) * 1e9;
    const lanes = v.lanes as number;
    const warnings: string[] = [];
    const maxSpec = DPHY_VERSIONS[DPHY_VERSIONS.length - 1].maxLaneBitsPerS;
    if (mode === 'fps') {
      const fmax = mipiMaxFps(w, h, b, lanes, laneBps, oh);
      if (laneBps > maxSpec) warnings.push(`Lane rate above ${maxSpec / 1e9} Gbit/s exceeds D-PHY v2.x.`);
      return {
        results: [
          { label: 'Maximum frame rate', value: fmax, unit: 'fps', kind: 'theoretical', highlight: true, precision: 5 },
          { label: 'Aggregate link rate', value: formatBitRate(lanes * laneBps) },
          { label: 'Frame period at max', value: 1000 / fmax, unit: 'ms', precision: 5 },
        ],
        steps: [
          { label: 'Bits per frame incl. overhead', latex: `${tex(w)} \\times ${tex(h)} \\times ${b} \\times (1 + ${tex(oh / 100)}) = ${tex(w * h * b * (1 + oh / 100))}\\ \\text{bit}` },
          { label: 'Max fps', latex: `f_{max} = \\frac{${lanes} \\times ${tex(laneBps)}}{${tex(w * h * b * (1 + oh / 100))}} = ${tex(fmax, 5)}\\ \\text{fps}` },
        ],
        warnings,
      };
    }
    const d = mipiDemand({ width: w, height: h, bitsPerPixel: b, fps: v.fps as number, overheadPct: oh });
    const steps = [
      { label: 'Payload', latex: `${tex(w)} \\times ${tex(h)} \\times ${b} \\times ${tex(v.fps as number)} = ${tex(d.payloadBitsPerS)}\\ \\text{bit/s}` },
      { label: 'With overhead', latex: `R = ${tex(d.payloadBitsPerS)} \\times (1 + ${tex(oh / 100)}) = ${tex(d.requiredBitsPerS)}\\ \\text{bit/s}` },
    ];
    const common = [
      { label: 'Payload rate', value: formatBitRate(d.payloadBitsPerS), kind: 'theoretical' as const },
      { label: 'Required incl. overhead', value: formatBitRate(d.requiredBitsPerS), kind: 'practical' as const },
    ];
    if (mode === 'rate') {
      const r = laneRateRequired(d.requiredBitsPerS, lanes);
      if (r > maxSpec) warnings.push(`Needs ${(r / 1e9).toFixed(2)} Gbit/s per lane — beyond D-PHY v2.x (${maxSpec / 1e9} Gbit/s). Use more lanes or C-PHY.`);
      else if (r > 2.5e9) warnings.push('Above 2.5 Gbit/s/lane requires D-PHY v2.x on both sensor and receiver.');
      steps.push({ label: 'Per lane', latex: `r_{lane} = \\frac{${tex(d.requiredBitsPerS)}}{${lanes}} = ${tex(r / 1e9, 4)}\\ \\text{Gbit/s}` });
      return { results: [{ label: 'Required lane rate', value: r / 1e9, unit: 'Gbit/s', kind: 'practical', highlight: true, precision: 4 }, ...common], steps, warnings };
    }
    const n = lanesRequired(d.requiredBitsPerS, laneBps);
    if (n > 4) warnings.push(`${n} lanes needed — most sensors/receivers support at most 4 data lanes. Raise the lane rate or reduce resolution/fps/bit depth.`);
    if (laneBps > maxSpec) warnings.push(`Lane rate above ${maxSpec / 1e9} Gbit/s exceeds D-PHY v2.x — confirm sensor and receiver support.`);
    const util = (d.requiredBitsPerS / (n * laneBps)) * 100;
    steps.push({ label: 'Lanes', latex: `N = \\left\\lceil \\frac{${tex(d.requiredBitsPerS)}}{${tex(laneBps)}} \\right\\rceil = \\lceil ${tex(d.requiredBitsPerS / laneBps, 4)} \\rceil = ${n}` });
    return {
      results: [
        { label: 'Lanes required', value: n, kind: 'practical', highlight: true },
        ...common,
        { label: 'Lane utilisation', value: util, unit: '%', precision: 4 },
      ],
      steps,
      warnings,
    };
  },
  relatedModules: ['m19', 'm17', 'm15'],
  references: [
    { title: 'MIPI CSI-2 specification overview', url: 'https://www.mipi.org/specifications/csi-2', source: 'MIPI Alliance' },
    { title: 'MIPI D-PHY specification overview', url: 'https://www.mipi.org/specifications/d-phy', source: 'MIPI Alliance' },
  ],
};

export default def;
