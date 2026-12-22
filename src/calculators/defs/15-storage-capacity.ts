import type { CalculatorDef } from '../types';
import { CalcValidationError } from '../types';
import { storageCapacity, DAYS_PER_MONTH } from '@/lib/calc/storage';
import { PIXEL_FORMAT_OPTIONS, bitsPerPixelFor } from '@/lib/calc/common';
import { tex } from '@/lib/calc/validate';
import { formatBytes, grouped } from '@/lib/units';

const def: CalculatorDef = {
  id: 'storage-capacity',
  number: 15,
  title: 'Storage capacity',
  category: 'Storage',
  description: 'Disk capacity for an image-recording system: data per image, second, hour, shift, day and month, total images retained and required capacity in TB and TiB.',
  formula: 'C = (S_{img} + M)\\cdot f \\cdot N_{cam} \\cdot \\delta \\cdot 3600\\,h_{day} \\cdot D_{ret} \\cdot (1+m)',
  variables: [
    { symbol: 'S_img', latex: 'S_{img}', description: 'Stored size per image (after compression)', unit: 'bytes' },
    { symbol: 'M', description: 'Metadata / sidecar per image', unit: 'bytes' },
    { symbol: 'f', description: 'Frame (save) rate per camera', unit: 'fps' },
    { symbol: 'N_cam', latex: 'N_{cam}', description: 'Number of cameras', unit: '–' },
    { symbol: 'δ', latex: '\\delta', description: 'Duty cycle: fraction of recording hours with images saved', unit: '–' },
    { symbol: 'h_day', latex: 'h_{day}', description: 'Recording hours per day', unit: 'h' },
    { symbol: 'D_ret', latex: 'D_{ret}', description: 'Retention period', unit: 'days' },
    { symbol: 'm', description: 'Capacity margin (filesystem, growth, RAID spare)', unit: '%' },
  ],
  assumptions: [
    'Decimal units for capacity (1 TB = 10¹² B) — disk vendors use decimal; operating systems often show TiB (2⁴⁰ B).',
    'Month = 30 days. Images are kept for the full retention period, then deleted (rolling buffer).',
    'Compressed size is an average; with "From resolution" the size is raw ÷ compression ratio.',
  ],
  practicalNotes: [
    'Theoretical capacity assumes a constant average image size. Compressed sizes vary with content — size for the upper end of measured file sizes.',
    'Filesystem overhead, small-file slack (cluster size) and RAID parity reduce usable capacity; the margin input covers these. 20–30 % is a common planning figure.',
  ],
  inputs: [
    { key: 'source', label: 'Image size from', type: 'select', default: 'format', options: [{ value: 'format', label: 'Resolution + format + compression' }, { value: 'direct', label: 'Direct size per image' }] },
    { key: 'width', label: 'Width', unit: 'px', default: 1000, min: 1, integer: true },
    { key: 'height', label: 'Height', unit: 'px', default: 1000, min: 1, integer: true },
    { key: 'format', label: 'Pixel format', type: 'select', default: 'Mono8', options: PIXEL_FORMAT_OPTIONS },
    { key: 'bpp', label: 'Custom bits per pixel', unit: 'bit', default: 8, min: 0, exclusiveMin: true },
    { key: 'cr', label: 'Compression ratio (1 = none)', unit: ': 1', default: 1, min: 1 },
    { key: 'directKB', label: 'Direct size per image', unit: 'KB', default: 2887, min: 0, exclusiveMin: true, help: 'Used when "Direct size" is selected' },
    { key: 'metaKB', label: 'Metadata per image', unit: 'KB', default: 0, min: 0 },
    { key: 'fps', label: 'Saved frames per second per camera', unit: 'fps', default: 10, min: 0, exclusiveMin: true },
    { key: 'cameras', label: 'Cameras', default: 1, min: 1, integer: true },
    { key: 'hours', label: 'Recording hours per day', unit: 'h', default: 8, min: 0, exclusiveMin: true, max: 24 },
    { key: 'duty', label: 'Duty cycle', unit: '%', default: 100, min: 0, exclusiveMin: true, max: 100 },
    { key: 'shift', label: 'Shift length', unit: 'h', default: 8, min: 0, exclusiveMin: true, max: 24 },
    { key: 'retention', label: 'Retention', unit: 'days', default: 30, min: 0, exclusiveMin: true },
    { key: 'margin', label: 'Capacity margin', unit: '%', default: 20, min: 0 },
  ],
  presets: [
    { name: '1000×1000 Mono8, 10 fps, 8 h, 30 days', values: { source: 'format', width: 1000, height: 1000, format: 'Mono8', cr: 1, fps: 10, hours: 8, retention: 30 } },
    { name: '20 MP JPEG ≈ 2887 KB, 1 fps, 24 h, 90 days', values: { source: 'direct', directKB: 2887, fps: 1, hours: 24, shift: 8, retention: 90, margin: 25 } },
    { name: '4 × 5 MP Mono8 PNG 2:1, 5 fps, 16 h, 14 days', values: { source: 'format', width: 2448, height: 2048, format: 'Mono8', cr: 2, cameras: 4, fps: 5, hours: 16, retention: 14, duty: 50 } },
  ],
  compute(v) {
    const fmt = v.format as string;
    let imageBytes: number;
    if (v.source === 'direct') imageBytes = (v.directKB as number) * 1e3;
    else {
      if (fmt === 'custom' && !((v.bpp as number) > 0)) throw new CalcValidationError('Custom bits per pixel must be > 0', 'bpp');
      imageBytes = ((v.width as number) * (v.height as number) * bitsPerPixelFor(fmt, v.bpp as number)) / 8 / (v.cr as number);
    }
    const r = storageCapacity({
      imageBytes,
      metadataBytes: (v.metaKB as number) * 1e3,
      fps: v.fps as number,
      cameras: v.cameras as number,
      hoursPerDay: v.hours as number,
      dutyCyclePct: v.duty as number,
      shiftHours: v.shift as number,
      retentionDays: v.retention as number,
      marginPct: v.margin as number,
    });
    const warnings: string[] = [];
    if ((v.shift as number) > (v.hours as number)) warnings.push('Shift is longer than recording hours per day; per-shift value is capped at the daily recording time.');
    if (r.imagesRetained > 1e7) warnings.push(`${grouped(r.imagesRetained, 4)} files retained: plan a folder hierarchy (date/hour) — filesystems slow down with millions of files per directory.`);
    return {
      results: [
        { label: 'Required capacity (decimal)', value: r.requiredBytes / 1e12, unit: 'TB', kind: 'practical', highlight: true, precision: 4 },
        { label: 'Required capacity (binary)', value: r.requiredBytes / 1024 ** 4, unit: 'TiB', kind: 'practical', precision: 4 },
        { label: 'Retained data without margin', value: r.retainedBytes / 1e12, unit: 'TB', kind: 'theoretical', precision: 4 },
        { label: 'Per image (incl. metadata)', value: formatBytes(r.bytesPerImage) },
        { label: 'Per second', value: formatBytes(r.bytesPerSecond) + '/s' },
        { label: 'Per minute', value: formatBytes(r.bytesPerMinute) },
        { label: 'Per hour', value: formatBytes(r.bytesPerHour) },
        { label: 'Per shift', value: formatBytes(r.bytesPerShift) },
        { label: 'Per day', value: formatBytes(r.bytesPerDay) },
        { label: `Per month (${DAYS_PER_MONTH} d)`, value: formatBytes(r.bytesPerMonth) },
        { label: 'Images per day', value: r.imagesPerDay, precision: 8 },
        { label: 'Images retained', value: r.imagesRetained, precision: 8 },
      ],
      steps: [
        { label: 'Per image', latex: `S_{img} + M = ${tex(imageBytes)} + ${tex((v.metaKB as number) * 1e3)} = ${tex(r.bytesPerImage)}\\ \\text{B}` },
        { label: 'Data rate', latex: `${tex(r.bytesPerImage)} \\times ${tex(v.fps as number)} \\times ${v.cameras} \\times ${tex((v.duty as number) / 100)} = ${tex(r.bytesPerSecond)}\\ \\text{B/s}` },
        { label: 'Per day', latex: `${tex(r.bytesPerSecond)} \\times 3600 \\times ${tex(v.hours as number)} = ${tex(r.bytesPerDay)}\\ \\text{B}` },
        { label: 'Retention', latex: `${tex(r.bytesPerDay)} \\times ${tex(v.retention as number)} = ${tex(r.retainedBytes)}\\ \\text{B}` },
        { label: 'With margin', latex: `${tex(r.retainedBytes)} \\times (1 + ${tex((v.margin as number) / 100)}) = ${tex(r.requiredBytes / 1e12, 4)}\\ \\text{TB} = ${tex(r.requiredBytes / 1024 ** 4, 4)}\\ \\text{TiB}` },
      ],
      warnings,
    };
  },
  relatedModules: ['m16', 'm12', 'm25'],
  references: [{ title: 'IEC 80000-13: binary prefixes', url: 'https://www.iso.org/standard/87648.html', source: 'ISO/IEC' }],
};

export default def;
