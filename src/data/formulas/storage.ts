import type { FormulaDef } from '../types';
import { v } from './helpers';

const C = 'Storage';

export const STORAGE_FORMULAS: FormulaDef[] = [
  {
    id: 'storage-capacity',
    category: C,
    name: 'Required storage capacity',
    latex: String.raw`C = S\, f\, N_{cam}\, \delta \cdot 3600\, h \cdot D \cdot (1 + m)`,
    variables: [v('S', 'Bytes per image incl. metadata', 'B'), v('f', 'Saved fps per camera', 'fps'), v('δ', 'Duty cycle', '–', String.raw`\delta`), v('h', 'Recording hours per day', 'h'), v('D', 'Retention', 'days'), v('m', 'Margin', '–')],
    assumptions: ['Constant average image size; rolling retention buffer.'],
    workedExample: String.raw`1 MB images, 10 fps, 1 camera, 8 h/day, 30 days, 20 % margin:

$$C = 10^6 \times 10 \times 28\,800 \times 30 \times 1.2 = 1.04\times10^{13}\ \text{B} = 10.4\ \text{TB} = 9.43\ \text{TiB}$$`,
    useCase: 'Specifying disks or NAS for traceability archives.',
    commonMistakes: ['Ordering "10 TB" and finding 9.1 TiB usable in the OS.'],
    calcId: 'storage-capacity',
    moduleId: 'm16',
  },
  {
    id: 'images-retained',
    category: C,
    name: 'Number of images retained',
    latex: String.raw`N_{img} = f\, N_{cam}\, \delta \cdot 3600\, h \cdot D`,
    variables: [v('N_img', 'Files on disk', '–', 'N_{img}')],
    assumptions: ['One file per image.'],
    workedExample: String.raw`$10 \times 1 \times 3600 \times 8 \times 30 = 8\,640\,000$ files — plan a date/hour folder hierarchy.`,
    useCase: 'Filesystem and database design.',
    commonMistakes: ['Putting millions of files in one directory.'],
    calcId: 'storage-capacity',
    moduleId: 'm16',
  },
  {
    id: 'recording-time',
    category: C,
    name: 'Recording time',
    latex: String.raw`t = \frac{C_{usable}}{R}`,
    variables: [v('C_usable', 'Usable free space', 'B', 'C_{usable}'), v('R', 'Sustained write rate', 'B/s')],
    assumptions: ['Constant rate.'],
    workedExample: String.raw`4 TB at 300.8 MB/s (5 MP Mono8, 60 fps): $t = 4\times10^{12}/300.8\times10^{6} = 13\,297$ s $= 3.69$ h.`,
    useCase: 'High-speed recording sessions.',
    commonMistakes: ['Using Mbit/s rates as MB/s (8× error).'],
    calcId: 'recording-time',
    moduleId: 'm16',
  },
  {
    id: 'disk-utilisation',
    category: C,
    name: 'Disk write utilisation',
    latex: String.raw`U = \frac{S\, f\, N_{cam}}{R_{spec}(1 - d)}`,
    variables: [v('R_spec', 'Rated sequential write', 'B/s', 'R_{spec}'), v('d', 'Derating fraction', '–')],
    assumptions: ['Derating covers SLC-cache exhaustion, fill level and concurrent reads (estimate).'],
    workedExample: String.raw`300.8 MB/s onto a 1000 MB/s SSD derated 50 %: $U = 300.8/500 = 60\,\%$.`,
    useCase: 'Avoiding dropped frames during long recordings.',
    commonMistakes: ['Trusting burst benchmark figures for hour-long sustained writes.'],
    calcId: 'disk-write-throughput',
    moduleId: 'm16',
  },
  {
    id: 'tb-to-tib',
    category: C,
    name: 'TB to TiB',
    latex: String.raw`C_{TiB} = \frac{C_{TB}\cdot 10^{12}}{2^{40}} \approx 0.9095\,C_{TB}`,
    variables: [v('C_TB', 'Capacity, decimal', 'TB', 'C_{TB}'), v('C_TiB', 'Capacity, binary', 'TiB', 'C_{TiB}')],
    assumptions: ['IEC prefixes.'],
    workedExample: String.raw`$10.368$ TB $\times 0.9095 = 9.43$ TiB.`,
    useCase: 'Matching vendor capacity to OS-reported capacity.',
    commonMistakes: ['Applying the 1024 factor only once instead of four times.'],
    calcId: 'storage-capacity',
    moduleId: 'm16',
  },
];
