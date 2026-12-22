import type { CalculatorDef } from '../types';
import { diskWriteThroughput, TYPICAL_WRITE_IOPS, type DiskType } from '@/lib/calc/storage';
import { tex } from '@/lib/calc/validate';
import { sig } from '@/lib/units';

const def: CalculatorDef = {
  id: 'disk-write-throughput',
  number: 17,
  title: 'Disk write throughput',
  category: 'Storage',
  description: 'Required sustained write rate and file rate for saving images, compared with a derated disk specification, plus an IOPS-style warning for many small files.',
  formula: 'R_{req} = S_{file} \\cdot N_{cam} \\cdot f, \\qquad R_{eff} = R_{spec}\\,(1 - d), \\qquad U = \\frac{R_{req}}{R_{eff}}',
  variables: [
    { symbol: 'S_file', latex: 'S_{file}', description: 'Size of each written file', unit: 'MB' },
    { symbol: 'f', description: 'Files per second per camera', unit: '1/s' },
    { symbol: 'N_cam', latex: 'N_{cam}', description: 'Cameras writing to the same disk', unit: '–' },
    { symbol: 'R_spec', latex: 'R_{spec}', description: 'Rated sequential write speed', unit: 'MB/s' },
    { symbol: 'd', description: 'Derating for sustained writes, fill level, SLC-cache exhaustion, concurrency', unit: '%' },
    { symbol: 'U', description: 'Disk utilisation', unit: '%' },
  ],
  assumptions: [
    'Datasheet sequential write speeds are best-case (empty drive, large blocks, often SLC cache). Sustained writes on consumer SSDs can drop to 10–50 % after the cache fills.',
    'IOPS figures per disk type are rough ESTIMATES for warning purposes only, not specifications.',
    'Each file costs ≈ ⌈size / I/O size⌉ data writes + ~2 metadata operations (create/close).',
  ],
  practicalNotes: [
    'Theoretical: bytes/s needed. Practical: the derated rate a disk sustains for hours. Keep utilisation below ~70 % for headroom.',
    'Thousands of small files per second stress the filesystem (metadata) more than the bandwidth. Batch into containers (video, HDF5, TIFF stacks) where possible.',
  ],
  inputs: [
    { key: 'fileMB', label: 'File size', unit: 'MB', default: 5.013504, min: 0, exclusiveMin: true },
    { key: 'fps', label: 'Files per second per camera', unit: '1/s', default: 60, min: 0, exclusiveMin: true },
    { key: 'cameras', label: 'Cameras', default: 1, min: 1, integer: true },
    { key: 'disk', label: 'Disk rated write', unit: 'MB/s', default: 1000, min: 0, exclusiveMin: true },
    { key: 'derate', label: 'Derating', unit: '%', default: 50, min: 0, max: 99 },
    {
      key: 'type',
      label: 'Disk type (for IOPS estimate)',
      type: 'select',
      default: 'nvme',
      options: [
        { value: 'hdd', label: 'HDD 7200 rpm' },
        { value: 'sata-ssd', label: 'SATA SSD' },
        { value: 'nvme', label: 'NVMe SSD' },
        { value: 'raid', label: 'HDD RAID (4 disks)' },
        { value: 'nas', label: 'NAS over network' },
      ],
    },
  ],
  presets: [
    { name: '5 MP Mono8 @ 60 fps on NVMe', values: { fileMB: 5.013504, fps: 60, cameras: 1, disk: 3000, derate: 50, type: 'nvme' } },
    { name: '1000×1000 Mono8 @ 500 fps on SATA SSD', values: { fileMB: 1, fps: 500, cameras: 1, disk: 520, derate: 30, type: 'sata-ssd' } },
    { name: '4 cameras 2.9 MB JPEG @ 10 fps on HDD', values: { fileMB: 2.887, fps: 10, cameras: 4, disk: 250, derate: 40, type: 'hdd' } },
  ],
  compute(v) {
    const filesPerS = (v.fps as number) * (v.cameras as number);
    const type = v.type as DiskType;
    const r = diskWriteThroughput({
      fileBytes: (v.fileMB as number) * 1e6,
      filesPerS,
      diskBytesPerS: (v.disk as number) * 1e6,
      deratingPct: v.derate as number,
      diskType: type,
    });
    const util = r.utilisation * 100;
    const warnings: string[] = [];
    if (util > 100) warnings.push(`Insufficient: required ${sig(r.requiredBytesPerS / 1e6, 4)} MB/s exceeds the derated ${sig(r.effectiveDiskBytesPerS / 1e6, 4)} MB/s — frames will be dropped or buffered until RAM runs out.`);
    else if (util > 70) warnings.push('Marginal: above ~70 % sustained utilisation leaves little headroom for background tasks, fragmentation and fill-level slowdown.');
    if (r.iopsUtilisation > 0.5) warnings.push(`File-rate warning: ≈ ${sig(r.estimatedIops, 4)} write ops/s vs a typical ${sig(TYPICAL_WRITE_IOPS[type], 3)} for this disk type (estimate). Small-file overhead may limit before bandwidth.`);
    return {
      results: [
        { label: 'Required write rate', value: r.requiredBytesPerS / 1e6, unit: 'MB/s', kind: 'theoretical', highlight: true, precision: 5 },
        { label: 'Derated disk rate', value: r.effectiveDiskBytesPerS / 1e6, unit: 'MB/s', kind: 'practical', precision: 5 },
        { label: 'Disk utilisation', value: util, unit: '%', kind: 'practical', highlight: true, precision: 4 },
        { label: 'Status', value: util > 100 ? 'insufficient' : util > 70 ? 'marginal' : 'OK' },
        { label: 'Headroom', value: r.headroomBytesPerS / 1e6, unit: 'MB/s', precision: 5 },
        { label: 'Files per second', value: filesPerS, unit: '1/s' },
        { label: 'Estimated write ops/s', value: r.estimatedIops, unit: 'IOPS', precision: 5 },
        { label: 'Per day (24 h)', value: (r.requiredBytesPerS * 86400) / 1e12, unit: 'TB', precision: 4 },
      ],
      steps: [
        { label: 'Required', latex: `R_{req} = ${tex(v.fileMB as number)} \\times ${tex(v.fps as number)} \\times ${v.cameras} = ${tex(r.requiredBytesPerS / 1e6)}\\ \\text{MB/s}` },
        { label: 'Derated', latex: `R_{eff} = ${tex(v.disk as number)} \\times (1 - ${tex((v.derate as number) / 100)}) = ${tex(r.effectiveDiskBytesPerS / 1e6)}\\ \\text{MB/s}` },
        { label: 'Utilisation', latex: `U = \\frac{${tex(r.requiredBytesPerS / 1e6)}}{${tex(r.effectiveDiskBytesPerS / 1e6)}} = ${tex(util, 4)}\\,\\%` },
        { label: 'Write ops', latex: `${tex(filesPerS)} \\times (\\lceil ${tex(v.fileMB as number)}\\,\\text{MB} / 1\\,\\text{MiB} \\rceil + 2) = ${tex(r.estimatedIops)}\\ \\text{ops/s}` },
      ],
      warnings,
    };
  },
  relatedModules: ['m16', 'm23'],
  references: [{ title: 'SNIA Solid State Storage Performance Test Specification (PTS)', url: 'https://www.snia.org/tech_activities/standards/curr_standards/pts', source: 'SNIA' }],
};

export default def;
