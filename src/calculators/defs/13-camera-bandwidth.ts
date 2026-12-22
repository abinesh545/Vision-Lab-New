import type { CalcResult, CalculatorDef } from '../types';
import { CalcValidationError } from '../types';
import { bitsPerPixelOf, cameraBandwidth, type CompressionSpec } from '@/lib/calc/bandwidth';
import { compareInterfaces, STATUS_LABEL } from '@/lib/calc/interfaces';
import { tex } from '@/lib/calc/validate';
import { PIXEL_FORMATS } from '@/lib/pixelFormats';
import { formatBitRate, formatBytes, sig } from '@/lib/units';

const def: CalculatorDef = {
  id: 'camera-bandwidth',
  number: 13,
  title: 'Camera bandwidth & interface check',
  category: 'Bandwidth',
  description: 'Data rate of one camera from resolution, pixel format, frame rate and compression, with overhead and safety margin, compared against USB, GigE, MIPI CSI-2, Camera Link and CoaXPress usable throughput.',
  formula: 'B = \\frac{W \\cdot H \\cdot b_{px}}{8 \\cdot C} \\cdot f_{fps}, \\qquad B_{req} = B\\,(1+o)(1+m)',
  modeFormulas: {
    resolution: 'B = \\frac{W \\cdot H \\cdot b_{px}}{8 \\cdot C} \\cdot f_{fps}, \\qquad B_{req} = B\\,(1+o)(1+m), \\qquad U_{if} = \\frac{B\\,(1+o)}{R_{nom} \\cdot \\eta_{usable}}',
    megapixels: 'B = \\frac{MP \\cdot 10^{6} \\cdot b_{px}}{8 \\cdot C} \\cdot f_{fps}, \\qquad B_{req} = B\\,(1+o)(1+m), \\qquad U_{if} = \\frac{B\\,(1+o)}{R_{nom} \\cdot \\eta_{usable}}',
  },
  variables: [
    { symbol: 'B', description: 'Payload data rate (image data only)', unit: 'B/s' },
    { symbol: 'W, H', description: 'Image width and height', unit: 'px' },
    { symbol: 'b_px', latex: 'b_{px}', description: 'Stored bits per pixel on the link (container/packing included)', unit: 'bit' },
    { symbol: 'C', description: 'Compression ratio (1 = uncompressed)', unit: '—' },
    { symbol: 'f_fps', latex: 'f_{fps}', description: 'Frame rate', unit: 'fps' },
    { symbol: 'o', description: 'Additional protocol overhead not covered by the interface estimate', unit: '%' },
    { symbol: 'm', description: 'Safety margin', unit: '%' },
    { symbol: 'R_nom', latex: 'R_{nom}', description: 'Nominal interface line rate (× lanes)', unit: 'bit/s' },
    { symbol: 'η_usable', latex: '\\eta_{usable}', description: 'Usable payload fraction of the nominal rate (estimate, configurable)', unit: '—' },
    { symbol: 'U_if', latex: 'U_{if}', description: 'Interface utilisation', unit: '%' },
  ],
  assumptions: [
    'Decimal units: 1 MB/s = 10⁶ B/s, 1 Gbit/s = 10⁹ bit/s.',
    'Pixel data is sent as a continuous bit stream (no stride padding); chunk data/metadata is covered by the overhead input.',
    'Interface usable fractions are ESTIMATES of sustained image payload including line coding (8b/10b, 128b/132b) and typical protocol headers — they are not guaranteed by any standard. Override them with the "Usable fraction override" input when you have measured values.',
    'Status: OK = demand × (1 + margin) fits the usable throughput; marginal = demand fits but the margin does not; insufficient = demand exceeds usable throughput.',
    'One camera per link (no shared USB controller / switch uplink). Use the multi-camera calculator for shared links.',
  ],
  practicalNotes: [
    'Nominal rates (e.g. "5 Gbit/s", "1 Gbit/s") are line or MAC rates — never the guaranteed image throughput. Both nominal and usable figures are shown.',
    'Practical throughput depends on the host controller, driver (filter driver, jumbo frames, USB transfer size), CPU load, cable quality and other devices on the same bus. Measure with the vendor viewer before committing to a design.',
    'Lossless compression ratios vary with scene content; size the link for the worst-case (least compressible) image.',
  ],
  inputs: [
    { key: 'width', label: 'Width', unit: 'px', default: 2448, min: 1, integer: true, modes: ['resolution'] },
    { key: 'height', label: 'Height', unit: 'px', default: 2048, min: 1, integer: true, modes: ['resolution'] },
    { key: 'mp', label: 'Resolution', unit: 'MP', default: 5, min: 0, exclusiveMin: true, modes: ['megapixels'] },
    {
      key: 'format', label: 'Pixel format', type: 'select', default: 'Mono8',
      options: [...PIXEL_FORMATS.map((p) => ({ value: p.id, label: `${p.id} (${p.bitsPerPixel} bpp)` })), { value: 'custom', label: 'Custom bits per pixel' }],
      help: 'Packed (…p) formats use fewer bits than 16-bit containers (Mono12 = 16 bpp, Mono12p = 12 bpp).',
    },
    { key: 'bpp', label: 'Custom bits per pixel', unit: 'bit', default: 8, min: 0, exclusiveMin: true, help: 'Used only when “Custom” is selected.' },
    { key: 'fps', label: 'Frame rate', unit: 'fps', default: 60, min: 0, exclusiveMin: true },
    {
      key: 'compression', label: 'Compression', type: 'select', default: 'none',
      options: [{ value: 'none', label: 'None (raw)' }, { value: 'ratio', label: 'Compression ratio' }, { value: 'size', label: 'Actual compressed frame size' }],
    },
    { key: 'ratio', label: 'Compression ratio', unit: ': 1', default: 1, min: 1, help: 'Used when compression = ratio. 1 = none.' },
    { key: 'compKB', label: 'Compressed frame size', unit: 'KB', default: 500, min: 0, exclusiveMin: true, help: 'Used when compression = actual size.' },
    { key: 'overhead', label: 'Additional protocol overhead', unit: '%', default: 0, min: 0, help: 'Chunk data, resends, timestamps… beyond what the interface estimate includes.' },
    { key: 'margin', label: 'Safety margin', unit: '%', default: 20, min: 0 },
    { key: 'usable', label: 'Usable fraction override', unit: '%', default: 0, min: 0, max: 100, help: '0 = use per-interface estimates from the table; otherwise applied to every interface.' },
    { key: 'mipiLanes', label: 'MIPI CSI-2 lanes', unit: 'lanes', default: 4, min: 1, max: 8, integer: true },
    { key: 'mipiRate', label: 'MIPI per-lane rate', unit: 'Gbit/s', default: 2.5, min: 0, exclusiveMin: true, help: 'D-PHY v1.2 ≤ 2.5, v2.1 ≤ 4.5 Gbit/s/lane.' },
    { key: 'cxpLanes', label: 'CoaXPress links', unit: 'links', default: 1, min: 1, max: 8, integer: true },
  ],
  modes: [
    { id: 'resolution', label: 'From width × height' },
    { id: 'megapixels', label: 'From megapixels' },
  ],
  presets: [
    { name: '5 MP @ 60 fps Mono8', description: '2448×2048 Mono8 at 60 fps ≈ 301 MB/s: far beyond GigE, fits USB 5Gbps (≈400 MB/s usable estimate) with a 20 % margin.', mode: 'resolution', values: { width: 2448, height: 2048, format: 'Mono8', fps: 60, compression: 'none', margin: 20 } },
    { name: '5 MP @ 60 fps BayerRG12 (unpacked)', description: '16-bit container doubles the data rate: USB 5Gbps becomes insufficient.', mode: 'resolution', values: { width: 2448, height: 2048, format: 'BayerRG12', fps: 60, compression: 'none', margin: 20 } },
    { name: '5 MP @ 60 fps BayerRG12p (packed)', mode: 'resolution', values: { width: 2448, height: 2048, format: 'BayerRG12p', fps: 60, compression: 'none', margin: 20 } },
    { name: '1600×720 RGB24 @ 30 fps', mode: 'resolution', values: { width: 1600, height: 720, format: 'RGB8', fps: 30, compression: 'none', margin: 20 } },
    { name: '1000×1000 Mono8 @ 100 fps', mode: 'resolution', values: { width: 1000, height: 1000, format: 'Mono8', fps: 100, compression: 'none', margin: 20 } },
    { name: '20 MP JPEG @ 10 fps (2.9 MB frames)', description: 'Compressed frame size from the 144 KB/MP JPEG case study (≈2887 KB per 20 MP frame).', mode: 'megapixels', values: { mp: 20, format: 'RGB8', fps: 10, compression: 'size', compKB: 2887, margin: 20 } },
  ],
  compute(v, mode) {
    const formatId = v.format as string;
    if (formatId === 'custom' && !((v.bpp as number) > 0)) throw new CalcValidationError('Custom bits per pixel must be > 0', 'bpp');
    const bpp = bitsPerPixelOf(formatId, v.bpp as number);
    const pixels = mode === 'megapixels' ? (v.mp as number) * 1e6 : (v.width as number) * (v.height as number);
    let compression: CompressionSpec = { kind: 'none' };
    if (v.compression === 'ratio') compression = { kind: 'ratio', ratio: v.ratio as number };
    if (v.compression === 'size') {
      const rawBytes = (pixels * bpp) / 8;
      const cb = (v.compKB as number) * 1e3;
      if (cb > rawBytes) throw new CalcValidationError(`Compressed frame (${formatBytes(cb)}) is larger than the raw frame (${formatBytes(rawBytes)}).`, 'compKB');
      compression = { kind: 'size', frameBytes: cb };
    }
    const fps = v.fps as number;
    const margin = (v.margin as number) / 100;
    const r = cameraBandwidth({ pixels, bitsPerPixel: bpp, fps, compression, overheadPct: v.overhead as number, marginPct: v.margin as number });
    const usable = (v.usable as number) > 0 ? (v.usable as number) / 100 : undefined;
    const rows = compareInterfaces(r.withOverheadBitsPerS, {
      marginFraction: margin,
      usableFraction: usable,
      mipiLanes: v.mipiLanes as number,
      mipiLaneRateBitsPerS: (v.mipiRate as number) * 1e9,
      cxpLanes: v.cxpLanes as number,
      frameBits: r.frameBytes * 8 * (1 + (v.overhead as number) / 100),
    });

    const ifaceResults: CalcResult[] = rows.map((row) => {
      const lanes = row.spec.perLane ? ` ×${row.capacity.lanes}` : '';
      return {
        label: `${row.spec.name}${lanes} — ${STATUS_LABEL[row.status]} · nominal ${formatBitRate(row.capacity.nominalBitsPerS, 3)}, usable ≈ ${formatBytes(row.capacity.usableBitsPerS / 8, 'decimal', 3)}/s, max ≈ ${sig(row.maxFps ?? 0, 3)} fps`,
        value: Number((row.utilisation * 100).toPrecision(4)),
        unit: '% used',
        kind: 'practical',
      };
    });

    const ok = rows.filter((x) => x.status === 'ok').map((x) => x.spec.name);
    const marginal = rows.filter((x) => x.status === 'marginal').map((x) => x.spec.name);
    const warnings: string[] = [];
    if (marginal.length) warnings.push(`Marginal (fits, but not with the ${sig(margin * 100)} % margin): ${marginal.join(', ')}.`);
    if (!ok.length) warnings.push('No listed interface carries this stream with the requested margin. Reduce resolution/ROI, frame rate or bit depth, use a packed format or compression, or split across links.');
    if (/^(Mono|BayerRG)1[02]$/.test(formatId)) warnings.push(`${formatId} uses a 16-bit container: the packed ${formatId}p variant needs ${formatId.endsWith('10') ? '37.5' : '25'} % less bandwidth.`);
    warnings.push('Usable throughput figures are planning estimates, not guaranteed values; verify on the target host.');

    const pixelStep = mode === 'megapixels' ? `N = ${tex(v.mp as number)} \\times 10^{6}\\ \\text{px}` : `N = ${v.width} \\times ${v.height} = ${tex(pixels)}\\ \\text{px}`;
    return {
      results: [
        { label: 'Payload data rate', value: r.payloadBytesPerS / 1e6, unit: 'MB/s', kind: 'theoretical', highlight: true },
        { label: 'Payload data rate (Mbit/s)', value: r.payloadBitsPerS / 1e6, unit: 'Mbit/s', kind: 'theoretical' },
        { label: 'Payload data rate (Gbit/s)', value: r.payloadBitsPerS / 1e9, unit: 'Gbit/s', kind: 'theoretical' },
        { label: 'Payload data rate (MiB/s)', value: r.payloadBytesPerS / 1024 ** 2, unit: 'MiB/s', kind: 'theoretical' },
        { label: 'Required throughput incl. overhead & margin', value: r.requiredBitsPerS / 1e9, unit: 'Gbit/s', kind: 'practical', highlight: true },
        { label: 'Required throughput incl. overhead & margin (MB/s)', value: r.requiredBitsPerS / 8e6, unit: 'MB/s', kind: 'practical' },
        { label: 'Frame size on link', value: r.frameBytes / 1e6, unit: 'MB' },
        { label: 'Effective compression ratio', value: r.compressionRatio, unit: ': 1', precision: 4 },
        ...ifaceResults,
      ],
      steps: [
        { label: 'Pixel count', latex: pixelStep },
        { label: 'Raw frame size', latex: `S_{raw} = \\frac{${tex(pixels)} \\times ${bpp}}{8} = ${tex(r.rawFrameBytes)}\\ \\text{B}` },
        ...(r.compressionRatio !== 1 ? [{ label: 'After compression', latex: `S = \\frac{${tex(r.rawFrameBytes)}}{${tex(r.compressionRatio, 4)}} = ${tex(r.frameBytes)}\\ \\text{B}` }] : []),
        { label: 'Payload rate', latex: `B = ${tex(r.frameBytes)}\\ \\text{B} \\times ${tex(fps)}\\ \\text{fps} = ${tex(r.payloadBytesPerS / 1e6)}\\ \\text{MB/s} = ${tex(r.payloadBitsPerS / 1e6)}\\ \\text{Mbit/s}` },
        { label: 'Overhead and margin', latex: `B_{req} = ${tex(r.payloadBitsPerS / 1e6)} \\times (1 + ${tex((v.overhead as number) / 100)}) \\times (1 + ${tex(margin)}) = ${tex(r.requiredBitsPerS / 1e6)}\\ \\text{Mbit/s}` },
        { label: 'Example utilisation (GigE)', latex: (() => { const g = rows.find((x) => x.spec.id === 'gige')!; return `U = \\frac{${tex(r.withOverheadBitsPerS / 1e6)}}{${tex(g.capacity.nominalBitsPerS / 1e6)} \\times ${tex(g.capacity.usableFraction)}} = ${tex(g.utilisation * 100, 4)}\\,\\%`; })() },
        { label: 'Interfaces that fit with margin', value: ok.length ? ok.join(', ') : 'none' },
      ],
      warnings,
    };
  },
  relatedModules: ['m15', 'm18', 'm19', 'm13', 'm14'],
  references: [
    { title: 'USB 3.2 Specification — Gen 1 8b/10b, Gen 2 128b/132b', url: 'https://www.usb.org/document-library/usb-32-revision-11-june-2022', source: 'USB-IF' },
    { title: 'GigE Vision standard', url: 'https://www.automate.org/vision/vision-standards/vision-standards-gige-vision', source: 'A3' },
    { title: 'Camera Link configurations (Base 255 MB/s … 80-bit 850 MB/s)', url: 'https://knowledge.ni.com/KnowledgeArticleDetails?id=kA00Z000000P7rmSAC', source: 'NI' },
    { title: 'CoaXPress roadmap (CXP-6 6.25 Gbit/s, CXP-12 12.5 Gbit/s per link)', url: 'https://www.coaxpress.com/roadmap/', source: 'JIIA / CoaXPress' },
    { title: 'MIPI D-PHY', url: 'https://www.mipi.org/specifications/d-phy', source: 'MIPI Alliance' },
  ],
};

export default def;
