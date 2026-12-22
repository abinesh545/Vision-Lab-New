import type { CalculatorDef } from '../types';
import { recordingTime, requiredSpace } from '@/lib/calc/storage';
import { SIZE_UNIT_OPTIONS, fromBytes, toBytes } from '@/lib/calc/common';
import { tex } from '@/lib/calc/validate';
import { formatBytes, formatDuration } from '@/lib/units';

const RATE_UNITS: Record<string, number> = { 'MB/s': 1e6, 'MiB/s': 1024 ** 2, 'GB/s': 1e9, 'Mbit/s': 1e6 / 8, 'Gbit/s': 1e9 / 8 };

const def: CalculatorDef = {
  id: 'recording-time',
  number: 16,
  title: 'Recording time',
  category: 'Storage',
  description: 'How long a disk lasts at a given sustained data rate — or how much space a recording of a given duration needs.',
  formula: 't = \\frac{C}{R}, \\qquad C = R \\cdot t',
  modeFormulas: { duration: 't = \\frac{C}{R}', space: 'C = R \\cdot t' },
  variables: [
    { symbol: 't', description: 'Recording duration', unit: 's' },
    { symbol: 'C', description: 'Available (free, usable) capacity', unit: 'bytes' },
    { symbol: 'R', description: 'Sustained data rate written to disk', unit: 'bytes/s' },
  ],
  assumptions: [
    'Constant average data rate. Bits vs bytes: 1 byte = 8 bit; Mbit/s rates are divided by 8.',
    'Decimal (TB, GB) and binary (TiB, GiB) capacity units are distinguished — a "1 TB" disk shows as 931 GiB.',
  ],
  practicalNotes: [
    'Usable capacity is lower than the label: filesystem metadata, reserved blocks and RAID parity. Many filesystems also slow down above ~80–90 % fill.',
    'The disk must also sustain the write rate — check Disk write throughput.',
  ],
  modes: [
    { id: 'duration', label: 'Space → duration' },
    { id: 'space', label: 'Duration → space' },
  ],
  inputs: [
    { key: 'capacity', label: 'Available space', default: 4, min: 0, exclusiveMin: true, modes: ['duration'] },
    { key: 'capUnit', label: 'Space unit', type: 'select', default: 'TB', options: SIZE_UNIT_OPTIONS },
    { key: 'hours', label: 'Duration', unit: 'h', default: 8, min: 0, exclusiveMin: true, modes: ['space'] },
    { key: 'rate', label: 'Data rate', default: 300.81, help: '5 MP Mono8 @ 60 fps = 300.81 MB/s', min: 0, exclusiveMin: true },
    { key: 'rateUnit', label: 'Rate unit', type: 'select', default: 'MB/s', options: Object.keys(RATE_UNITS).map((u) => ({ value: u, label: u })) },
    { key: 'usable', label: 'Usable fraction of space', unit: '%', default: 90, min: 0, exclusiveMin: true, max: 100, modes: ['duration'] },
  ],
  presets: [
    { name: '4 TB at 5 MP Mono12p 60 fps (451.2 MB/s)', mode: 'duration', values: { capacity: 4, capUnit: 'TB', rate: 451.215, rateUnit: 'MB/s', usable: 90 } },
    { name: '1 TB at GigE line rate (1 Gbit/s)', mode: 'duration', values: { capacity: 1, capUnit: 'TB', rate: 1, rateUnit: 'Gbit/s', usable: 100 } },
    { name: '8 h shift at 30 MB/s', mode: 'space', values: { hours: 8, rate: 30, rateUnit: 'MB/s', capUnit: 'TB' } },
  ],
  compute(v, mode) {
    const unit = v.capUnit as string;
    const rateBps = (v.rate as number) * RATE_UNITS[v.rateUnit as string];
    if (mode === 'space') {
      const t = (v.hours as number) * 3600;
      const bytes = requiredSpace(t, rateBps);
      return {
        results: [
          { label: 'Required space', value: fromBytes(bytes, unit), unit, kind: 'theoretical', highlight: true, precision: 5 },
          { label: 'Readable', value: `${formatBytes(bytes)} = ${formatBytes(bytes, 'binary')}` },
          { label: 'Rate in bytes/s', value: rateBps, unit: 'B/s' },
        ],
        steps: [
          { label: 'Rate', latex: `R = ${tex(v.rate as number)}\\ \\text{${v.rateUnit}} = ${tex(rateBps)}\\ \\text{B/s}` },
          { label: 'Space', latex: `C = ${tex(rateBps)} \\times ${tex(t)}\\ \\text{s} = ${tex(bytes)}\\ \\text{B}` },
        ],
        warnings: ['Add 10–30 % free-space margin: full filesystems write slower and fragment.'],
      };
    }
    const raw = toBytes(v.capacity as number, unit);
    const usable = raw * ((v.usable as number) / 100);
    const t = recordingTime(usable, rateBps);
    return {
      results: [
        { label: 'Recording time', value: formatDuration(t), kind: 'practical', highlight: true },
        { label: 'Seconds', value: t, unit: 's', precision: 6 },
        { label: 'Hours', value: t / 3600, unit: 'h', precision: 5 },
        { label: 'Usable space', value: formatBytes(usable) },
      ],
      steps: [
        { label: 'Usable capacity', latex: `C = ${tex(v.capacity as number)}\\ \\text{${unit}} \\times ${tex((v.usable as number) / 100)} = ${tex(usable)}\\ \\text{B}` },
        { label: 'Rate', latex: `R = ${tex(v.rate as number)}\\ \\text{${v.rateUnit}} = ${tex(rateBps)}\\ \\text{B/s}` },
        { label: 'Duration', latex: `t = \\frac{${tex(usable)}}{${tex(rateBps)}} = ${tex(t)}\\ \\text{s}` },
      ],
    };
  },
  relatedModules: ['m16', 'm15'],
  references: [{ title: 'IEC 80000-13: binary prefixes', url: 'https://www.iso.org/standard/87648.html', source: 'ISO/IEC' }],
};

export default def;
