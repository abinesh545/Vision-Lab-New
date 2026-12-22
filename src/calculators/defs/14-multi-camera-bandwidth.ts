import type { CalculatorDef } from '../types';
import { CalcValidationError } from '../types';
import { bitsPerPixelOf, multiCameraBandwidth } from '@/lib/calc/bandwidth';
import { getInterface, INTERFACES, interfaceCapacity, linkStatus, STATUS_LABEL } from '@/lib/calc/interfaces';
import { tex } from '@/lib/calc/validate';
import { PIXEL_FORMATS } from '@/lib/pixelFormats';
import { formatBitRate, sig } from '@/lib/units';

const def: CalculatorDef = {
  id: 'multi-camera-bandwidth',
  number: 14,
  title: 'Multi-camera shared-link bandwidth',
  category: 'Bandwidth',
  description: 'N identical cameras sharing one link, USB host controller or switch uplink: aggregate demand vs usable capacity, headroom, per-camera maximum frame rate and maximum camera count.',
  formula: 'B_{agg} = N \\cdot \\frac{W H b_{px}}{8} \\cdot f_{fps}\\,(1+o), \\qquad U = \\frac{B_{agg}}{R_{usable}}',
  modeFormulas: {
    demand: 'B_{agg} = N \\cdot \\frac{W H b_{px}}{8} \\cdot f_{fps}\\,(1+o), \\qquad U = \\frac{B_{agg}}{R_{usable}}, \\qquad f_{max} = \\frac{R_{usable}}{N \\cdot S \\cdot 8\\,(1+o)}',
    cameras: 'N_{max} = \\left\\lfloor \\frac{R_{usable}}{S \\cdot 8 \\cdot f_{fps}\\,(1+o)\\,(1+m)} \\right\\rfloor',
  },
  variables: [
    { symbol: 'N', description: 'Number of identical cameras on the shared link', unit: '—' },
    { symbol: 'S', description: 'Bytes per frame per camera (W·H·b_px/8)', unit: 'B' },
    { symbol: 'f_fps', latex: 'f_{fps}', description: 'Frame rate per camera', unit: 'fps' },
    { symbol: 'o', description: 'Additional protocol overhead', unit: '%' },
    { symbol: 'm', description: 'Safety margin', unit: '%' },
    { symbol: 'R_usable', latex: 'R_{usable}', description: 'Usable throughput of the shared link (nominal × usable fraction)', unit: 'bit/s' },
    { symbol: 'U', description: 'Link utilisation', unit: '%' },
  ],
  assumptions: [
    'All cameras are identical and stream continuously at the same frame rate (worst case: simultaneous triggering is averaged over one frame period).',
    'The shared bottleneck is a single link: a switch uplink, NIC port or USB host controller. Per-camera links are assumed not to be the limit.',
    'Usable fraction is an ESTIMATE (configurable). Nominal rate × usable fraction = usable capacity.',
    'Burst effects are not modelled: simultaneously triggered GigE cameras can overflow switch buffers even when the average fits — use inter-packet delay / frame-transmission delay.',
  ],
  practicalNotes: [
    'GigE Vision: set packet delay (GevSCPD) or DeviceLinkThroughputLimit so each camera uses ≤ 1/N of the uplink.',
    'USB: several USB3 ports usually share one host controller — the controller, not the port, is the shared bottleneck.',
  ],
  inputs: [
    { key: 'cameras', label: 'Number of cameras', unit: '—', default: 4, min: 1, integer: true, modes: ['demand'] },
    { key: 'width', label: 'Width', unit: 'px', default: 1920, min: 1, integer: true },
    { key: 'height', label: 'Height', unit: 'px', default: 1200, min: 1, integer: true },
    {
      key: 'format', label: 'Pixel format', type: 'select', default: 'Mono8',
      options: [...PIXEL_FORMATS.map((p) => ({ value: p.id, label: `${p.id} (${p.bitsPerPixel} bpp)` })), { value: 'custom', label: 'Custom bits per pixel' }],
    },
    { key: 'bpp', label: 'Custom bits per pixel', unit: 'bit', default: 8, min: 0, exclusiveMin: true, help: 'Used only when “Custom” is selected.' },
    { key: 'fps', label: 'Frame rate per camera', unit: 'fps', default: 10, min: 0, exclusiveMin: true },
    { key: 'overhead', label: 'Additional protocol overhead', unit: '%', default: 0, min: 0 },
    { key: 'margin', label: 'Safety margin', unit: '%', default: 20, min: 0 },
    {
      key: 'link', label: 'Shared link', type: 'select', default: '10gige',
      options: [...INTERFACES.filter((i) => !i.perLane).map((i) => ({ value: i.id, label: i.name })), { value: 'custom', label: 'Custom link rate' }],
    },
    { key: 'linkGbps', label: 'Custom nominal link rate', unit: 'Gbit/s', default: 10, min: 0, exclusiveMin: true, help: 'Used only when “Custom” is selected.' },
    { key: 'usable', label: 'Usable fraction', unit: '%', default: 0, min: 0, max: 100, help: '0 = table estimate for the selected link (custom: 90 %).' },
  ],
  modes: [
    { id: 'demand', label: 'Aggregate demand', description: 'Given N cameras' },
    { id: 'cameras', label: 'Max cameras', description: 'How many cameras fit at this fps' },
  ],
  presets: [
    { name: '4 × 2.3 MP @ 10 fps on 10GigE uplink', mode: 'demand', values: { cameras: 4, width: 1920, height: 1200, format: 'Mono8', fps: 10, link: '10gige' } },
    { name: '4 × 5 MP @ 10 fps on one GigE NIC', description: '4 × 2448×2048 Mono8 at 10 fps ≈ 200 MB/s on a 1 Gbit/s link — insufficient.', mode: 'demand', values: { cameras: 4, width: 2448, height: 2048, format: 'Mono8', fps: 10, link: 'gige' } },
    { name: '3 × 5 MP @ 60 fps on one USB 5Gbps controller', mode: 'demand', values: { cameras: 3, width: 2448, height: 2048, format: 'Mono8', fps: 60, link: 'usb5' } },
    { name: 'How many 1000×1000 @ 30 fps on GigE?', mode: 'cameras', values: { width: 1000, height: 1000, format: 'Mono8', fps: 30, link: 'gige' } },
  ],
  compute(v, mode) {
    const formatId = v.format as string;
    if (formatId === 'custom' && !((v.bpp as number) > 0)) throw new CalcValidationError('Custom bits per pixel must be > 0', 'bpp');
    const bpp = bitsPerPixelOf(formatId, v.bpp as number);
    const frameBytes = ((v.width as number) * (v.height as number) * bpp) / 8;
    const fps = v.fps as number;
    const oh = v.overhead as number;
    const m = (v.margin as number) / 100;
    const linkId = v.link as string;
    const override = (v.usable as number) > 0 ? (v.usable as number) / 100 : undefined;
    let nominal: number;
    let usableFrac: number;
    let linkName: string;
    if (linkId === 'custom') {
      nominal = (v.linkGbps as number) * 1e9;
      usableFrac = override ?? 0.9;
      linkName = 'custom link';
    } else {
      const spec = getInterface(linkId);
      const cap = interfaceCapacity(spec, { usableFraction: override });
      nominal = cap.nominalBitsPerS;
      usableFrac = cap.usableFraction;
      linkName = spec.name;
    }
    const usableBits = nominal * usableFrac;
    const perCamBits = frameBytes * 8 * fps * (1 + oh / 100);

    if (mode === 'cameras') {
      const nMax = Math.floor(usableBits / (perCamBits * (1 + m)) + 1e-9);
      const nNoMargin = Math.floor(usableBits / perCamBits + 1e-9);
      const warnings: string[] = ['Usable capacity is an estimate; verify with all cameras streaming simultaneously.'];
      if (nMax === 0) warnings.push('Even one camera exceeds the link with the requested margin at this frame rate.');
      return {
        results: [
          { label: 'Max cameras (with margin)', value: nMax, unit: 'cameras', kind: 'practical', highlight: true },
          { label: 'Max cameras (no margin)', value: nNoMargin, unit: 'cameras', kind: 'theoretical' },
          { label: 'Per-camera demand', value: perCamBits / 8e6, unit: 'MB/s' },
          { label: 'Usable link capacity', value: usableBits / 8e6, unit: 'MB/s', kind: 'practical' },
          { label: 'Nominal link rate', value: nominal / 1e9, unit: 'Gbit/s', kind: 'theoretical' },
        ],
        steps: [
          { label: 'Per-camera demand', latex: `B_{cam} = ${tex(frameBytes)}\\ \\text{B} \\times 8 \\times ${tex(fps)} \\times (1 + ${tex(oh / 100)}) = ${tex(perCamBits / 1e6)}\\ \\text{Mbit/s}` },
          { label: 'Usable capacity', latex: `R_{usable} = ${tex(nominal / 1e6)} \\times ${tex(usableFrac)} = ${tex(usableBits / 1e6)}\\ \\text{Mbit/s}` },
          { label: 'Max cameras', latex: `N_{max} = \\left\\lfloor \\frac{${tex(usableBits / 1e6)}}{${tex(perCamBits / 1e6)} \\times ${tex(1 + m)}} \\right\\rfloor = ${nMax}` },
        ],
        warnings,
      };
    }

    const N = v.cameras as number;
    const r = multiCameraBandwidth({ cameras: N, frameBytes, fps, overheadPct: oh, usableBitsPerS: usableBits });
    const status = linkStatus(r.aggregateBitsPerS, usableBits, m);
    const warnings: string[] = [];
    if (status === 'insufficient') warnings.push(`Aggregate demand exceeds the usable capacity of the ${linkName}: frames will be dropped or cameras will be throttled to ≈ ${sig(r.maxFpsPerCamera, 3)} fps each.`);
    if (status === 'marginal') warnings.push(`Fits, but without the ${sig(m * 100)} % safety margin — expect resends/drops under load.`);
    warnings.push('Simultaneous triggering creates bursts above the average rate; configure packet delay / throughput limits per camera.');
    return {
      results: [
        { label: `Aggregate demand — ${STATUS_LABEL[status]}`, value: r.aggregateBitsPerS / 8e6, unit: 'MB/s', kind: 'theoretical', highlight: true },
        { label: 'Aggregate demand (Gbit/s)', value: r.aggregateBitsPerS / 1e9, unit: 'Gbit/s', kind: 'theoretical' },
        { label: 'Link utilisation', value: r.utilisation * 100, unit: '%', kind: 'practical', highlight: true },
        { label: 'Usable link capacity', value: usableBits / 8e6, unit: 'MB/s', kind: 'practical' },
        { label: 'Nominal link rate', value: nominal / 1e9, unit: 'Gbit/s', kind: 'theoretical' },
        { label: 'Headroom', value: r.headroomBitsPerS / 8e6, unit: 'MB/s', kind: 'practical' },
        { label: 'Per-camera demand', value: r.perCameraBitsPerS / 8e6, unit: 'MB/s' },
        { label: 'Max fps per camera (all N streaming)', value: r.maxFpsPerCamera, unit: 'fps', kind: 'practical' },
        { label: 'Max cameras at this fps (no margin)', value: r.maxCameras, unit: 'cameras' },
      ],
      steps: [
        { label: 'Frame size', latex: `S = \\frac{${v.width} \\times ${v.height} \\times ${bpp}}{8} = ${tex(frameBytes)}\\ \\text{B}` },
        { label: 'Per-camera demand', latex: `B_{cam} = ${tex(frameBytes)} \\times 8 \\times ${tex(fps)} \\times (1 + ${tex(oh / 100)}) = ${tex(r.perCameraBitsPerS / 1e6)}\\ \\text{Mbit/s}` },
        { label: 'Aggregate', latex: `B_{agg} = ${N} \\times ${tex(r.perCameraBitsPerS / 1e6)} = ${tex(r.aggregateBitsPerS / 1e6)}\\ \\text{Mbit/s}` },
        { label: 'Usable capacity', latex: `R_{usable} = ${tex(nominal / 1e6)} \\times ${tex(usableFrac)} = ${tex(usableBits / 1e6)}\\ \\text{Mbit/s}` },
        { label: 'Utilisation', latex: `U = \\frac{${tex(r.aggregateBitsPerS / 1e6)}}{${tex(usableBits / 1e6)}} = ${tex(r.utilisation * 100, 4)}\\,\\%` },
        { label: 'Per-camera max fps', latex: `f_{max} = \\frac{${tex(usableBits / 1e6)}\\ \\text{Mbit/s}}{${N} \\times ${tex((frameBytes * 8 * (1 + oh / 100)) / 1e6)}\\ \\text{Mbit}} = ${tex(r.maxFpsPerCamera, 4)}\\ \\text{fps}` },
        { label: 'Link', value: `${linkName}: nominal ${formatBitRate(nominal)}, usable ≈ ${formatBitRate(usableBits)} (${sig(usableFrac * 100, 3)} %, estimate)` },
      ],
      warnings,
    };
  },
  relatedModules: ['m15', 'm19', 'm18', 'm23'],
  references: [
    { title: 'GigE Vision standard', url: 'https://www.automate.org/vision/vision-standards/vision-standards-gige-vision', source: 'A3' },
    { title: 'USB3 Vision standard', url: 'https://www.automate.org/vision/vision-standards/vision-standards-usb3-vision', source: 'A3' },
  ],
};

export default def;
